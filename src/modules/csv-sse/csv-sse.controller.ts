import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { AppError, logger } from "shared-lib-pg";
import { CsvSseDto, type CsvSseRequest } from "./csv-sse.dto.ts";
import type { CsvSseService } from "./csv-sse.service.ts";

const DOWNLOAD_STARTED = "DOWNLOAD_STARTED";

export class CsvSseController {
  private readonly service: CsvSseService;

  constructor(service: CsvSseService) {
    this.service = service;
  }

  async CsvSse(context: { body: CsvSseRequest }): Promise<ResponseType> {
    try {
      const data = await this.service.StartService(context.body);
      return { data, status: DOWNLOAD_STARTED };
    } catch (error) {
      if (error instanceof AppError) {
        return {
          status: error.code,
          error: {
            message: error.message,
          },
        };
      }
      const log = logger();
      log.error(`Failed to start CSV download: ${error}`);
      throw error;
    }
  }

  register(app: Elysia): void {
    const csvSse = this.CsvSse.bind(this);
    const csvSseOptions = { body: CsvSseDto.RequestSchema };
    app.post("/csv-sse", csvSseOptions, csvSse);
  }
}
