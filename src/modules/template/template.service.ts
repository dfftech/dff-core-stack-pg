import { CallHbs, type RequestBodyType } from "dff-util";
import { AppError, logger, session_user } from "shared-lib-pg";
import type { TemplateRenderDto, TemplateSaveDto, TemplateSearchRequest } from "./template.dto.ts";
import type { TemplateEntity } from "./template.entity.ts";
import { DEFAULT_LANG, TemplateMapper } from "./template.mapper.ts";
import type { TemplateRepository } from "./template.repository.ts";

export class TemplateService {
  private readonly repository: TemplateRepository;

  constructor(repository: TemplateRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: TemplateEntity, isNew: boolean): TemplateEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { createdOn: now, createdBy: by } : {};
    return { ...entity, updatedOn: now, updatedBy: by, ...created };
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) return null;
    return TemplateMapper.ToView(entity);
  }

  async FindByNameLangService(templateId: string, lang?: string): Promise<TemplateEntity | null> {
    const rawLocale = lang || DEFAULT_LANG;
    const locale = rawLocale.trim() || DEFAULT_LANG;
    const localeId = `${templateId}_${locale}`;
    const fallbackId = `${templateId}_${DEFAULT_LANG}`;
    const ids = [templateId, localeId, fallbackId];
    const uniqueIds: string[] = [];
    for (const id of ids) {
      if (id && !uniqueIds.includes(id)) uniqueIds.push(id);
    }

    if (uniqueIds.length) {
      const byId = await this.repository.FindByIds(uniqueIds);
      for (const wanted of [templateId, localeId, fallbackId]) {
        for (const row of byId) {
          if (row.id === wanted) return row;
        }
      }
    }

    const byName = await this.repository.FindActiveByNameLang(templateId, locale);
    if (byName) return byName;

    if (locale !== DEFAULT_LANG) {
      const en = await this.repository.FindActiveByNameLang(templateId, DEFAULT_LANG);
      if (en) return en;
    }
    return null;
  }

  SaveValidation(dto: TemplateSaveDto): string | null {
    if (!dto.name || dto.name === "") return "INVALID_TEMPLATE_NAME";
    if (dto.content == null || dto.content === "") return "INVALID_TEMPLATE";
    return null;
  }

  async SaveService(dto: TemplateSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const invalid = this.SaveValidation(dto);
      if (invalid) throw new AppError(invalid);
      const fromDto = TemplateMapper.FromDto(dto);
      const exists = await this.repository.ExistsById(fromDto.id);
      const isNew = !exists;
      const entity = this.AuditUpdate(fromDto, isNew);
      if (isNew) {
        await this.repository.Insert(entity);
      } else {
        await this.repository.UpdateEditable(entity);
      }
      log.info(`Saved template: ${entity.id}`);
      return TemplateMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save template: ${error}`);
      throw error;
    }
  }

  async SearchService(input: TemplateSearchRequest) {
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const data = TemplateMapper.ToViewList(page.rows);
    return { data, total: page.total, limit, skip };
  }

  async RenderService(input: TemplateRenderDto): Promise<string> {
    const log = logger();
    try {
      if (!input.templateId) throw new AppError("INVALID_DATA");
      const row = await this.FindByNameLangService(input.templateId, input.lang);
      if (!row?.content) throw new AppError("INVALID_DATA");
      const context = { data: input.data ?? {} } as RequestBodyType;
      const html = await CallHbs(row.content, context);
      const rendered = Array.isArray(html) ? html.join("") : html;
      return rendered;
    } catch (error) {
      log.error(`Failed to render template: ${error}`);
      throw error;
    }
  }
}
