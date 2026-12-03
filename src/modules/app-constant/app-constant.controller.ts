import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import {
  AppConstantDto,
  type AppConstantIdParams,
  type AppConstantSaveDto,
  type AppConstantSearchDto,
  type AppConstantTypeParams,
} from "./app-constant.dto.ts";
import type { AppConstantService } from "./app-constant.service.ts";

export class AppConstantController {
  private readonly service: AppConstantService;

  constructor(service: AppConstantService) {
    this.service = service;
  }

  async SaveAppConstant(context: { body: AppConstantSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchAppConstants(context: { body: AppConstantSearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdAppConstant(context: { params: AppConstantIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async TypeAppConstant(context: { params: AppConstantTypeParams }): Promise<ResponseType> {
    const data = await this.service.TypeService(context.params.type);
    return { data, total: data.length, status: LISTED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const saveAppConstant = this.SaveAppConstant.bind(this);
    const searchAppConstants = this.SearchAppConstants.bind(this);
    const entityByIdAppConstant = this.EntityByIdAppConstant.bind(this);
    const typeAppConstant = this.TypeAppConstant.bind(this);
    const saveOptions = { body: AppConstantDto.SaveSchema };
    const searchOptions = { body: AppConstantDto.SearchSchema };
    const entityOptions = { params: AppConstantDto.IdParamsSchema };
    const typeOptions = { params: AppConstantDto.TypeParamsSchema };
    app.post("/app-constant-save", saveOptions, saveAppConstant);
    app.post("/app-constant-search", searchOptions, searchAppConstants);
    app.get("/app-constant-entity/:id", entityOptions, entityByIdAppConstant);
    app.get("/app-constant-type/:type", typeOptions, typeAppConstant);
  }
}
