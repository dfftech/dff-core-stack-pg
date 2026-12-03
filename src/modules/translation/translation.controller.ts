import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import {
  TranslationDto,
  type TranslationDataDto,
  type TranslationFillDto,
  type TranslationIdParams,
  type TranslationLangDto,
  type TranslationLangParams,
  type TranslationSaveDto,
  type TranslationSearchDto,
  type TranslationTextDto,
} from "./translation.dto.ts";
import type { TranslationService } from "./translation.service.ts";

const TRANSLATED_SUCCESSFULLY = "TRANSLATED_SUCCESSFULLY";

export class TranslationController {
  private readonly service: TranslationService;

  constructor(service: TranslationService) {
    this.service = service;
  }

  async SaveTranslation(context: { body: TranslationSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchTranslations(context: { body: TranslationSearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async DataTranslation(context: { body: TranslationDataDto }): Promise<ResponseType> {
    const data = await this.service.DataService(context.body);
    return { data, status: LISTED_SUCCESSFULLY };
  }

  async LangTranslation(context: { body: TranslationLangDto }): Promise<ResponseType> {
    const data = await this.service.LangService(context.body);
    return { data, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdTranslation(context: { params: TranslationIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async TextTranslation(context: { body: TranslationTextDto }): Promise<ResponseType> {
    const data = await this.service.TextService(context.body);
    return { data, status: TRANSLATED_SUCCESSFULLY };
  }

  async MapTranslation(context: { params: TranslationLangParams }): Promise<ResponseType> {
    const data = await this.service.MapService(context.params.lang);
    return { data, status: LISTED_SUCCESSFULLY };
  }

  async FillTranslation(context: { body: TranslationFillDto }): Promise<ResponseType> {
    const data = await this.service.FillService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const saveTranslation = this.SaveTranslation.bind(this);
    const searchTranslations = this.SearchTranslations.bind(this);
    const dataTranslation = this.DataTranslation.bind(this);
    const langTranslation = this.LangTranslation.bind(this);
    const entityByIdTranslation = this.EntityByIdTranslation.bind(this);
    const textTranslation = this.TextTranslation.bind(this);
    const mapTranslation = this.MapTranslation.bind(this);
    const fillTranslation = this.FillTranslation.bind(this);
    const saveOptions = { body: TranslationDto.SaveSchema };
    const searchOptions = { body: TranslationDto.SearchSchema };
    const dataOptions = { body: TranslationDto.DataSchema };
    const langOptions = { body: TranslationDto.LangSchema };
    const entityOptions = { params: TranslationDto.IdParamsSchema };
    const textOptions = { body: TranslationDto.TextSchema };
    const mapOptions = { params: TranslationDto.LangParamsSchema };
    const fillOptions = { body: TranslationDto.FillSchema };
    app.post("/translation-save", saveOptions, saveTranslation);
    app.post("/translation-search", searchOptions, searchTranslations);
    app.post("/translation-data", dataOptions, dataTranslation);
    app.post("/translation-lang", langOptions, langTranslation);
    app.get("/translation-entity/:id", entityOptions, entityByIdTranslation);
    app.post("/translation-text", textOptions, textTranslation);
    app.get("/translation-map/:lang", mapOptions, mapTranslation);
    app.post("/translation-fill", fillOptions, fillTranslation);
  }
}
