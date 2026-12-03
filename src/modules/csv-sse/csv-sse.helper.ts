import type { Readable } from "node:stream";
import { MAX_CSV_BYTES, type CsvSseRecordError } from "./csv-sse.dto.ts";

const PRIVATE_IPV4_RANGES = [
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\./,
  /^100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
  /^172\.(?:1[6-9]|2\d|3[01])\./,
];

const IPV6_BRACKETS = /^\[|\]$/g;

export class CsvProcessingError extends Error {
  readonly code: string;

  constructor(code: string, cause?: unknown) {
    const options = { cause };
    super(code, options);
    this.code = code;
    this.name = "CsvProcessingError";
  }
}

export function errorMessage(reason: unknown): string {
  if (reason instanceof Error) {
    return reason.message;
  }
  if (typeof reason === "string" && reason.trim()) {
    return reason;
  }
  return "Invalid CSV record";
}

export function takeRecordErrors(errors: CsvSseRecordError[]): CsvSseRecordError[] {
  return errors.splice(0);
}

export function normalizeHeaders(headers: (string | null | undefined)[]): (string | undefined)[] {
  const normalized: (string | undefined)[] = [];
  for (const header of headers) {
    const value = header?.trim() ? header : undefined;
    normalized.push(value);
  }
  return normalized;
}

export function isPrivateHost(hostname: string): boolean {
  const lowerHost = hostname.toLowerCase();
  const host = lowerHost.replace(IPV6_BRACKETS, "");
  if (host === "localhost" || host === "::1" || host === "0:0:0:0:0:0:0:1") {
    return true;
  }
  for (const range of PRIVATE_IPV4_RANGES) {
    if (range.test(host)) {
      return true;
    }
  }
  return false;
}

export class CsvStreamContext {
  readonly batch: Record<string, string>[] = [];

  readonly recordErrors: CsvSseRecordError[] = [];

  downloadedBytes = 0;

  processed = 0;

  batches = 0;

  private readonly stream: Readable;

  constructor(stream: Readable) {
    this.stream = stream;
  }

  trackDownloadedBytes(chunk: Buffer): void {
    this.downloadedBytes += chunk.length;
    if (this.downloadedBytes > MAX_CSV_BYTES) {
      const tooLarge = new CsvProcessingError("CSV_FILE_TOO_LARGE");
      this.stream.destroy(tooLarge);
    }
  }

  collectRecordError(record: unknown, rowNumber: number, reason?: unknown): void {
    const message = errorMessage(reason);
    const recordError = { record, rowNumber, message };
    this.recordErrors.push(recordError);
  }
}
