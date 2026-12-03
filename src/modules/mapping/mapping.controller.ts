import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import {
  MappingDto,
  type MappingBatchSaveRequest,
  type MappingIdParams,
  type MappingSaveDto,
  type MappingSearchRequest,
  type MappingTypeParams,
} from "./mapping.dto.ts";
import type { MappingService } from "./mapping.service.ts";

export class MappingController {
  private readonly service: MappingService;

  constructor(service: MappingService) {
    this.service = service;
  }

  async SaveMapping(context: { body: MappingSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async BatchSaveMapping(context: { body: MappingBatchSaveRequest }): Promise<ResponseType> {
    const data = await this.service.BatchSaveService(context.body);
    return { data, total: data.length, status: SAVED_SUCCESSFULLY };
  }

  async SearchMappings(context: { body: MappingSearchRequest }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdMapping(context: { params: MappingIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async TypeMapping(context: { params: MappingTypeParams }): Promise<ResponseType> {
    const data = await this.service.TypeService(context.params.type);
    return { data, total: data.length, status: LISTED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const saveMapping = this.SaveMapping.bind(this);
    const batchSaveMapping = this.BatchSaveMapping.bind(this);
    const searchMappings = this.SearchMappings.bind(this);
    const entityByIdMapping = this.EntityByIdMapping.bind(this);
    const typeMapping = this.TypeMapping.bind(this);
    const saveOptions = { body: MappingDto.SaveSchema };
    const batchSaveOptions = { body: MappingDto.BatchSaveSchema };
    const searchOptions = { body: MappingDto.SearchSchema };
    const entityOptions = { params: MappingDto.IdParamsSchema };
    const typeOptions = { params: MappingDto.TypeParamsSchema };
    app.post("/mapping-save", saveOptions, saveMapping);
    app.post("/mapping-batch-save", batchSaveOptions, batchSaveMapping);
    app.post("/mapping-search", searchOptions, searchMappings);
    app.get("/mapping-entity/:id", entityOptions, entityByIdMapping);
    app.get("/mapping-type/:type", typeOptions, typeMapping);
  }
}
