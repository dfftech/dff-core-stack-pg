import { AppCodeByType } from "dff-util";
import { AppError, logger, session_user } from "shared-lib-pg";
import type { SiteContentGetRequest, SiteContentSaveDto, SiteContentSearchDto } from "./site-content.dto.ts";
import type { SiteContentEntity } from "./site-content.entity.ts";
import { SiteContentMapper } from "./site-content.mapper.ts";
import type { SiteContentRepository } from "./site-content.repository.ts";

const DEFAULT_LANG = "en-US";

const MAX_TYPE_LENGTH = 64;

const HTML_TAG = /<\/?[a-z][^>]*>/i;

const NUMERIC_COMPARE = { numeric: true };

const appCodeByType = AppCodeByType as (name: string, type?: string | null) => string;

function compareLatest(a: SiteContentEntity, b: SiteContentEntity): number {
  return (
    b.version.localeCompare(a.version, undefined, NUMERIC_COMPARE) ||
    b.updated_at.getTime() - a.updated_at.getTime()
  );
}

export class SiteContentService {
  private readonly repository: SiteContentRepository;

  constructor(repository: SiteContentRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: SiteContentEntity, isNew: boolean): SiteContentEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created } as SiteContentEntity;
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) {
      return null;
    }
    return SiteContentMapper.ToView(entity);
  }

  NormalizeType(type: unknown): string {
    const text = String(type ?? "");
    const trimmed = text.trim();
    return trimmed.toUpperCase();
  }

  SaveValidation(dto: SiteContentSaveDto): string | null {
    const type = this.NormalizeType(dto.type);
    if (!type || type.length > MAX_TYPE_LENGTH) {
      return "INVALID_SITE_CONTENT_TYPE";
    }
    if (!dto.version) {
      return "INVALID_SITE_CONTENT_VERSION";
    }
    if (typeof dto.content !== "string" || !dto.content.trim()) {
      return "INVALID_SITE_CONTENT_CONTENT";
    }
    if (HTML_TAG.test(dto.content)) {
      return "INVALID_SITE_CONTENT_MARKDOWN";
    }
    return null;
  }

  async SaveService(dto: SiteContentSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const invalid = this.SaveValidation(dto);
      if (invalid) {
        throw new AppError(invalid);
      }
      const type = this.NormalizeType(dto.type);
      const langText = String(dto.lang ?? "");
      const lang = langText.trim() || DEFAULT_LANG;
      const id = dto.id || appCodeByType(`${dto.version}_${lang}`, type);
      const found = await this.repository.FindById(id);
      const existing = found ?? null;
      const merged = SiteContentMapper.ToEntity(dto, id, type, lang, existing);
      const isNew = !existing;
      const audited = this.AuditUpdate(merged, isNew);
      const entity = await this.repository.Save(audited, isNew);
      log.info(`Saved site content: ${entity.id}`);
      return SiteContentMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save site content: ${error}`);
      throw error;
    }
  }

  async SearchService(input: SiteContentSearchDto) {
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const data = SiteContentMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }

  async Latest(type: string, locale: string): Promise<SiteContentEntity | undefined> {
    const rows = await this.repository.FindActiveByTypeLang(type, locale);
    const sorted = rows.sort(compareLatest);
    return sorted[0];
  }

  async GetService(input: SiteContentGetRequest): Promise<Record<string, unknown> | null> {
    const type = this.NormalizeType(input.type);
    if (!type || type.length > MAX_TYPE_LENGTH) {
      throw new AppError("INVALID_SITE_CONTENT_TYPE");
    }
    const langText = String(input.lang ?? "");
    const lang = langText.trim() || DEFAULT_LANG;
    let entity = await this.Latest(type, lang);
    if (!entity && lang !== DEFAULT_LANG) {
      entity = await this.Latest(type, DEFAULT_LANG);
    }
    if (!entity) {
      return null;
    }
    return SiteContentMapper.ToView(entity);
  }
}
