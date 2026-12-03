import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import { LocaleDto, type LocaleIdParams, type LocaleSaveDto, type LocaleSearchDto } from "./locale.dto.ts";
import type { LocaleService } from "./locale.service.ts";

export class LocaleController {
  private readonly service: LocaleService;

  constructor(service: LocaleService) {
    this.service = service;
  }

  async SaveLocale(context: { body: LocaleSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchLocales(context: { body: LocaleSearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdLocale(context: { params: LocaleIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  register(app: Elysia): void {
    const saveLocale = this.SaveLocale.bind(this);
    const searchLocales = this.SearchLocales.bind(this);
    const entityByIdLocale = this.EntityByIdLocale.bind(this);
    const saveOptions = { body: LocaleDto.SaveSchema };
    const searchOptions = { body: LocaleDto.SearchSchema };
    const entityOptions = { params: LocaleDto.IdParamsSchema };
    app.post("/locale-save", saveOptions, saveLocale);
    app.post("/locale-search", searchOptions, searchLocales);
    app.get("/locale-entity/:id", entityOptions, entityByIdLocale);
  }
}
