import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import {
  SiteContentDto,
  type SiteContentGetQuery,
  type SiteContentIdParams,
  type SiteContentSaveDto,
  type SiteContentSearchDto,
  type SiteContentTypeParams,
} from "./site-content.dto.ts";
import type { SiteContentService } from "./site-content.service.ts";

const RETRIEVED_SUCCESSFULLY = "RETRIEVED_SUCCESSFULLY";

export class SiteContentController {
  private readonly service: SiteContentService;

  constructor(service: SiteContentService) {
    this.service = service;
  }

  async SaveSiteContent(context: { body: SiteContentSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchSiteContents(context: { body: SiteContentSearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdSiteContent(context: { params: SiteContentIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async GetSiteContent(context: { params: SiteContentTypeParams; query: SiteContentGetQuery }): Promise<ResponseType> {
    const input = { type: context.params.type, lang: context.query.lang };
    const data = await this.service.GetService(input);
    return { data, status: RETRIEVED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const saveSiteContent = this.SaveSiteContent.bind(this);
    const searchSiteContents = this.SearchSiteContents.bind(this);
    const entityByIdSiteContent = this.EntityByIdSiteContent.bind(this);
    const getSiteContent = this.GetSiteContent.bind(this);
    const saveOptions = { body: SiteContentDto.SaveSchema };
    const searchOptions = { body: SiteContentDto.SearchSchema };
    const entityOptions = { params: SiteContentDto.IdParamsSchema };
    const getOptions = { params: SiteContentDto.TypeParamsSchema, query: SiteContentDto.GetQuerySchema };
    app.post("/site-content-save", saveOptions, saveSiteContent);
    app.post("/site-content-search", searchOptions, searchSiteContents);
    app.get("/site-content-entity/:id", entityOptions, entityByIdSiteContent);
    app.get("/site-content-get/:type", getOptions, getSiteContent);
  }
}
