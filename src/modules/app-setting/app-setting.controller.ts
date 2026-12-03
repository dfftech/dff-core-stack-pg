import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import {
  AppSettingDto,
  type AppSettingIdParams,
  type AppSettingSaveDto,
  type AppSettingSearchDto,
  type AppSettingTypeParams,
} from "./app-setting.dto.ts";
import type { AppSettingService } from "./app-setting.service.ts";

export class AppSettingController {
  private readonly service: AppSettingService;

  constructor(service: AppSettingService) {
    this.service = service;
  }

  async SaveAppSetting(context: { body: AppSettingSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchAppSettings(context: { body: AppSettingSearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdAppSetting(context: { params: AppSettingIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async TypeAppSetting(context: { params: AppSettingTypeParams }): Promise<ResponseType> {
    const data = await this.service.TypeService(context.params.type);
    return { data, total: data.length, status: LISTED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const saveAppSetting = this.SaveAppSetting.bind(this);
    const searchAppSettings = this.SearchAppSettings.bind(this);
    const entityByIdAppSetting = this.EntityByIdAppSetting.bind(this);
    const typeAppSetting = this.TypeAppSetting.bind(this);
    const saveOptions = { body: AppSettingDto.SaveSchema };
    const searchOptions = { body: AppSettingDto.SearchSchema };
    const entityOptions = { params: AppSettingDto.IdParamsSchema };
    const typeOptions = { params: AppSettingDto.TypeParamsSchema };
    app.post("/app-setting-save", saveOptions, saveAppSetting);
    app.post("/app-setting-search", searchOptions, searchAppSettings);
    app.get("/app-setting-entity/:id", entityOptions, entityByIdAppSetting);
    app.get("/app-setting-type/:type", typeOptions, typeAppSetting);
  }
}
