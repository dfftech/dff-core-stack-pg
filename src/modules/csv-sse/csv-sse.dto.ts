import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export const DEFAULT_BATCH_SIZE = 25;
export const MAX_BATCH_SIZE = 1_000;
export const MAX_CSV_BYTES = 10 * 1024 * 1024 * 1024;
export const MAX_CSV_ROWS = 100_000;

export class CsvSseDto {
  static readonly RequestSchema = t.Object({
    uploadId: t.String(),
    url: t.String(),
    topic: t.String(),
    key: t.Optional(t.String()),
    batchSize: t.Optional(t.Number()),
    maxBatches: t.Optional(t.Number()),
    batchNo: t.Optional(t.Number()),
  });
}

export type CsvSseRequest = Static<typeof CsvSseDto.RequestSchema>;

export type NormalizedCsvSseRequest = Omit<CsvSseRequest, "key" | "batchSize"> & {
  key: string | null;
  batchSize: number;
};

export type CsvSseStartResult = {
  message: "DOWNLOAD_STARTED";
  topic: string;
};

export type CsvSseRecordError = {
  record: unknown;
  rowNumber: number;
  message: string;
};

export type CsvSseTopicMessage = {
  event: string;
  requestId: string;
  tenant?: string;
  branch?: string;

  limit: number;
  processed: number;
  data: Record<string, string>[];
  error: CsvSseRecordError[] | { code: string }[];
};

export type CsvKafkaContext = {
  requestId: string;
  tenant?: string;
  branch?: string;
};

export type PendingBatch = {
  data: Record<string, string>[];
  processed: number;
};
