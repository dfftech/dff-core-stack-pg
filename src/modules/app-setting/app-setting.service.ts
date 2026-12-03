import { AppError, logger, session_user } from "shared-lib-pg";
import type { AppSettingSaveDto, AppSettingSearchDto } from "./app-setting.dto.ts";
import type { AppSettingEntity } from "./app-setting.entity.ts";
import { AppSettingMapper } from "./app-setting.mapper.ts";
import type { AppSettingRepository } from "./app-setting.repository.ts";

export class AppSettingService {
  private readonly repository: AppSettingRepository;

  constructor(repository: AppSettingRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: AppSettingEntity, isNew: boolean): AppSettingEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created } as AppSettingEntity;
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) return null;
    return AppSettingMapper.ToView(entity);
  }

  async DataByIdService(id: string): Promise<Record<string, unknown>> {
    const row = await this.repository.FindDataById(id);
    if (!row?.active) return {};
    const data = row.data;
    if (data && typeof data === "object" && !Array.isArray(data)) {
      return data as Record<string, unknown>;
    }
    return {};
  }

  async TypeService(type: string): Promise<Record<string, unknown>[]> {
    const value = String(type ?? "").trim();
    if (!value) throw new AppError("INVALID_SETTING_TYPE");
    const rows = await this.repository.FindActiveByType(value);
    return AppSettingMapper.ToViewList(rows);
  }

  SaveValidation(dto: AppSettingSaveDto): string | null {
    if (!dto.type) return "INVALID_SETTING_TYPE";
    if (!dto.code) return "INVALID_SETTING_CODE";
    return null;
  }

  async SaveService(dto: AppSettingSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const invalid = this.SaveValidation(dto);
      if (invalid) throw new AppError(invalid);
      const fromDto = AppSettingMapper.FromDto(dto);
      const found = await this.repository.FindById(fromDto.id);
      const existing = found ?? null;
      const merged = { ...(existing ?? {}), ...fromDto } as AppSettingEntity;
      const isNew = !existing;
      const audited = this.AuditUpdate(merged, isNew);
      const entity = await this.repository.Save(audited, isNew);
      log.info(`Saved app setting: ${entity.id}`);
      return AppSettingMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save app setting: ${error}`);
      throw error;
    }
  }

  async SearchService(input: AppSettingSearchDto) {
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const data = AppSettingMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }
}
