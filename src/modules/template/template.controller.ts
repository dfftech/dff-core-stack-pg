import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import {
  TemplateDto,
  type TemplateIdParams,
  type TemplateRenderDto,
  type TemplateSaveDto,
  type TemplateSearchRequest,
} from "./template.dto.ts";
import type { TemplateService } from "./template.service.ts";

const RETRIEVED_SUCCESSFULLY = "RETRIEVED_SUCCESSFULLY";

export class TemplateController {
  private readonly service: TemplateService;

  constructor(service: TemplateService) {
    this.service = service;
  }

  async SaveTemplate(context: { body: TemplateSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchTemplates(context: { body: TemplateSearchRequest }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdTemplate(context: { params: TemplateIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async RenderTemplate(context: { body: TemplateRenderDto }): Promise<ResponseType> {
    const data = await this.service.RenderService(context.body);
    return { data, status: RETRIEVED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const saveTemplate = this.SaveTemplate.bind(this);
    const searchTemplates = this.SearchTemplates.bind(this);
    const entityByIdTemplate = this.EntityByIdTemplate.bind(this);
    const renderTemplate = this.RenderTemplate.bind(this);
    const saveOptions = { body: TemplateDto.SaveSchema };
    const searchOptions = { body: TemplateDto.SearchSchema };
    const entityOptions = { params: TemplateDto.IdParamsSchema };
    const renderOptions = { body: TemplateDto.RenderSchema };
    app.post("/template-save", saveOptions, saveTemplate);
    app.post("/template-search", searchOptions, searchTemplates);
    app.get("/template-entity/:id", entityOptions, entityByIdTemplate);
    app.post("/template-render", renderOptions, renderTemplate);
  }
}
