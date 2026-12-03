import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { AppError, logger } from "shared-lib-pg";
import {
  MappingEntityDto,
  type MappingBatchEntityDataRequest,
  type MappingEntityDataRequest,
} from "./mapping-entity.dto.ts";
import type { MappingEntityService } from "./mapping-entity.service.ts";

const MAPPED_SUCCESSFULLY = "MAPPED_SUCCESSFULLY";

export class MappingEntityController {
  private readonly service: MappingEntityService;

  constructor(service: MappingEntityService) {
    this.service = service;
  }

  async EntityDataMapping(context: { body: MappingEntityDataRequest }): Promise<ResponseType> {
    try {
      const data = await this.service.EntityDataService(context.body);
      return { data, status: MAPPED_SUCCESSFULLY };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      const log = logger();
      log.error(`Failed to map entity data: ${error}`);
      return { data: null, error: "Failed to map entity data" };
    }
  }

  async BatchEntityDataMapping(context: { body: MappingBatchEntityDataRequest }): Promise<ResponseType> {
    try {
      const data = await this.service.BatchEntityDataService(context.body);
      return { data, total: data.length, status: MAPPED_SUCCESSFULLY };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      const log = logger();
      log.error(`Failed to batch map entity data: ${error}`);
      return { data: null, error: "Failed to batch map entity data" };
    }
  }

  register(app: Elysia): void {
    const entityDataMapping = this.EntityDataMapping.bind(this);
    const batchEntityDataMapping = this.BatchEntityDataMapping.bind(this);
    const entityDataOptions = { body: MappingEntityDto.EntityDataSchema };
    const batchEntityDataOptions = { body: MappingEntityDto.BatchEntityDataSchema };
    app.post("/mapping-entity-data", entityDataOptions, entityDataMapping);
    app.post("/mapping-batch-entity-data", batchEntityDataOptions, batchEntityDataMapping);
  }
}
