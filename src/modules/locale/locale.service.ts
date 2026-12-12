import { LangCountryCode } from "dff-util";
import { AppError, logger, session_user } from "shared-lib-pg";
import type { LocaleSaveDto, LocaleSearchDto } from "./locale.dto.ts";
import type { LocaleEntity } from "./locale.entity.ts";
import { LocaleMapper } from "./locale.mapper.ts";
import type { LocaleBasicRow, LocaleRepository } from "./locale.repository.ts";

const LANG_PATTERN = /^[a-zA-Z]{2}-[a-zA-Z]{2}$/;

export class LocaleService {
  private readonly repository: LocaleRepository;

  constructor(repository: LocaleRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: LocaleEntity, isNew: boolean): LocaleEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created };
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) {
      return null;
    }
    return LocaleMapper.ToView(entity);
  }

  async ActiveBasicService(): Promise<LocaleBasicRow[]> {
    return this.repository.FindActiveBasic();
  }

  SaveValidation(dto: LocaleSaveDto): string | null {
    const id = dto.id || dto.lang || "";
    if (!id || !LANG_PATTERN.test(id)) {
      return "INVALID_LANG";
    }
    const meta = LangCountryCode(id);
    if (!meta.name) {
      return "INVALID_LANG";
    }
    if (dto.dir && dto.dir !== "ltr" && dto.dir !== "rtl") {
      return "INVALID_LANG_DIR";
    }
    return null;
  }

  async SaveService(dto: LocaleSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const invalid = this.SaveValidation(dto);
      if (invalid) {
        throw new AppError(invalid);
      }
      const fromDto = LocaleMapper.FromLocale(dto);
      const found = await this.repository.FindById(fromDto.id);
      const existing = found ?? null;
      const merged = { ...(existing ?? {}), ...fromDto };
      const isNew = !existing;
      const audited = this.AuditUpdate(merged, isNew);
      const entity = await this.repository.Save(audited, isNew);
      log.info(`Saved locale: ${entity.id}`);
      return LocaleMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save locale: ${error}`);
      throw error;
    }
  }

  async SearchService(input: LocaleSearchDto) {
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const data = LocaleMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }
}
