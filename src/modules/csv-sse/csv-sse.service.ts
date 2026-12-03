import { ConstKeys } from "dff-util";
import { parse } from "fast-csv";
import { Readable } from "node:stream";
import { AppError, logger, session_meta, type AppLogger, type KafkaClient } from "shared-lib-pg";
import {
  DEFAULT_BATCH_SIZE,
  MAX_BATCH_SIZE,
  MAX_CSV_BYTES,
  MAX_CSV_ROWS,
  type CsvKafkaContext,
  type CsvSseRecordError,
  type CsvSseRequest,
  type CsvSseStartResult,
  type CsvSseTopicMessage,
  type NormalizedCsvSseRequest,
  type PendingBatch,
} from "./csv-sse.dto.ts";
import {
  CsvProcessingError,
  CsvStreamContext,
  errorMessage,
  isPrivateHost,
  normalizeHeaders,
  takeRecordErrors,
} from "./csv-sse.helper.ts";

const TOPIC_PATTERN = /^[a-zA-Z0-9._-]+$/;

const ALLOWED_PROTOCOLS = ["http:", "https:"];

const CSV_ACCEPT = "text/csv,application/csv,text/plain;q=0.9,*/*;q=0.1";

type CsvFailureLogData = {
  topic: string;
  tenant?: string;
  branch?: string;
};

function logBackgroundFailure(log: AppLogger, logData: CsvFailureLogData, error: unknown): void {
  const message = errorMessage(error);
  const data = { ...logData, error: message };
  log.error("CSV background processing failed", data);
}

function parseCsvUrl(text: string): URL {
  try {
    return new URL(text);
  } catch {
    throw new AppError("INVALID_CSV_URL");
  }
}

async function fetchCsv(url: string): Promise<Response> {
  const headers = { Accept: CSV_ACCEPT };
  const options: RequestInit = { redirect: "error", headers };
  try {
    return await fetch(url, options);
  } catch {
    throw new AppError("CSV_DOWNLOAD_FAILED");
  }
}

async function validateCSV(input: CsvSseRequest): Promise<{ request: NormalizedCsvSseRequest; response: Response }> {
  if (!input.uploadId?.trim()) {
    throw new AppError("CSV_UPLOAD_ID_REQUIRED");
  }
  if (!input.topic?.trim()) {
    throw new AppError("CSV_TOPIC_REQUIRED");
  }
  const trimmedTopic = input.topic.trim();
  if (!TOPIC_PATTERN.test(trimmedTopic)) {
    throw new AppError("INVALID_CSV_TOPIC");
  }

  const url = parseCsvUrl(input.url);
  const isAllowedProtocol = ALLOWED_PROTOCOLS.includes(url.protocol);
  if (!isAllowedProtocol || url.username || url.password || isPrivateHost(url.hostname)) {
    throw new AppError("INVALID_CSV_URL");
  }

  const batchSize = input.batchSize ?? DEFAULT_BATCH_SIZE;
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > MAX_BATCH_SIZE) {
    throw new AppError("INVALID_BATCH_SIZE");
  }
  if (input.maxBatches !== undefined && (!Number.isInteger(input.maxBatches) || input.maxBatches < 1)) {
    throw new AppError("INVALID_MAX_BATCHES");
  }
  if (input.batchNo !== undefined && (!Number.isInteger(input.batchNo) || input.batchNo < 1)) {
    throw new AppError("INVALID_BATCH_NO");
  }

  const key = input.key?.trim() || null;
  const urlText = url.toString();
  const topic = input.topic.trim();
  const request = { ...input, url: urlText, topic, key, batchSize };
  const response = await fetchCsv(request.url);

  if (!response.ok || !response.body) {
    throw new AppError("CSV_DOWNLOAD_FAILED");
  }

  const contentLengthHeader = response.headers.get("content-length");
  const contentLength = Number(contentLengthHeader);
  if (Number.isFinite(contentLength) && contentLength > MAX_CSV_BYTES) {
    await response.body.cancel();
    throw new AppError("CSV_FILE_TOO_LARGE");
  }

  return { request, response };
}

export class CsvSseService {
  private readonly kafka: KafkaClient;

  constructor(kafka: KafkaClient) {
    this.kafka = kafka;
  }

  async StartService(input: CsvSseRequest): Promise<CsvSseStartResult> {
    const { tenant_id: tenant, branch_id: branch } = session_meta();
    const { request, response } = await validateCSV(input);

    const kafkaContext = { requestId: request.uploadId, tenant, branch };
    const log = logger();
    const failureLogData = { topic: request.topic, tenant, branch };
    const onFailure = logBackgroundFailure.bind(null, log, failureLogData);
    const processing = this.ProcessCsv(request, response, kafkaContext);
    void processing.catch(onFailure);

    return { message: "DOWNLOAD_STARTED", topic: request.topic };
  }

  async PublishCsvBatch(
    topic: string,
    event: string,
    batch: PendingBatch,
    recordErrors: CsvSseRecordError[],
    kafkaContext: CsvKafkaContext,
    limit: number,
    key: string | null,
  ): Promise<void> {
    const error = takeRecordErrors(recordErrors);
    const message: CsvSseTopicMessage = {
      event,
      requestId: kafkaContext.requestId,
      tenant: kafkaContext.tenant,
      branch: kafkaContext.branch,
      limit,
      processed: batch.processed,
      data: batch.data,
      error,
    };
    await this.kafka.publish(topic, key, message);
  }

  async PublishRequestBatch(
    input: NormalizedCsvSseRequest,
    event: string,
    batch: PendingBatch,
    context: CsvStreamContext,
    kafkaContext: CsvKafkaContext,
  ): Promise<void> {
    await this.PublishCsvBatch(input.topic, event, batch, context.recordErrors, kafkaContext, input.batchSize, input.key);
  }

  async ProcessCsv(input: NormalizedCsvSseRequest, response: Response, kafkaContext: CsvKafkaContext): Promise<void> {
    const byteLimitedBody = Readable.fromWeb(response.body as never);
    const parserOptions = {
      headers: normalizeHeaders,
      ignoreEmpty: true,
      strictColumnHandling: true,
      trim: true,
    };
    const parser = parse<Record<string, string>, Record<string, string>>(parserOptions);
    const context = new CsvStreamContext(byteLimitedBody);
    const trackDownloadedBytes = context.trackDownloadedBytes.bind(context);
    const collectRecordError = context.collectRecordError.bind(context);

    byteLimitedBody.on("data", trackDownloadedBytes);
    parser.on("data-invalid", collectRecordError);
    byteLimitedBody.pipe(parser);

    let pending: PendingBatch | null = null;

    try {
      for await (const row of parser) {
        if (pending) {
          await this.PublishRequestBatch(input, ConstKeys.PROCESSING, pending, context, kafkaContext);
          pending = null;
        }

        context.processed += 1;
        if (context.processed > MAX_CSV_ROWS) {
          throw new CsvProcessingError("CSV_ROW_LIMIT_EXCEEDED");
        }

        const currentBatchNo = context.batches + 1;
        const isCurrentBatchWanted = input.batchNo === undefined || input.batchNo === currentBatchNo;
        if (isCurrentBatchWanted) {
          context.batch.push(row);
        }
        if (context.processed % input.batchSize !== 0) {
          continue;
        }

        context.batches += 1;
        if (isCurrentBatchWanted) {
          const data = context.batch.splice(0);
          pending = { data, processed: context.processed };
        }
        if (
          (input.batchNo !== undefined && context.batches >= input.batchNo) ||
          (input.maxBatches !== undefined && context.batches >= input.maxBatches)
        ) {
          byteLimitedBody.destroy();
          parser.destroy();
          break;
        }
      }

      if (context.batch.length > 0) {
        context.batches += 1;
        const data = context.batch.splice(0);
        pending = { data, processed: context.processed };
      }
      const finalBatch = pending ?? { data: [], processed: context.processed };
      await this.PublishRequestBatch(input, ConstKeys.ACTION_COMPLETED, finalBatch, context, kafkaContext);
    } catch (error) {
      byteLimitedBody.destroy();
      parser.destroy();
      const code = error instanceof CsvProcessingError ? error.code : "CSV_PROCESSING_FAILED";
      const failedMessage: CsvSseTopicMessage = {
        event: ConstKeys.OPERATION_FAILED,
        requestId: kafkaContext.requestId,
        tenant: kafkaContext.tenant,
        branch: kafkaContext.branch,
        limit: input.batchSize,
        processed: context.processed,
        data: [],
        error: [{ code }],
      };
      await this.kafka.publish(input.topic, input.key, failedMessage);
      throw error;
    }
  }
}
