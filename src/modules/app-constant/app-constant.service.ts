import { AppError, logger, session_user } from "shared-lib-pg";
import type { AppConstantSaveDto, AppConstantSearchDto } from "./app-constant.dto.ts";
import type { AppConstantEntity } from "./app-constant.entity.ts";
import { AppConstantMapper } from "./app-constant.mapper.ts";
import type { AppConstantRepository } from "./app-constant.repository.ts";

export class AppConstantService {
  private readonly repository: AppConstantRepository;

  constructor(repository: AppConstantRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: AppConstantEntity, isNew: boolean): AppConstantEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created } as AppConstantEntity;
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) {
      return null;
    }
    return AppConstantMapper.ToView(entity);
  }

  async DataByIdService(id: string): Promise<Record<string, unknown>> {
    const row = await this.repository.FindDataById(id);
    if (!row?.active) {
      return {};
    }
    const data = row.data;
    if (data && typeof data === "object" && !Array.isArray(data)) {
      return data as Record<string, unknown>;
    }
    return {};
  }

  async TypeService(type: string): Promise<Record<string, unknown>[]> {
    const text = String(type ?? "");
    const value = text.trim();
    if (!value) {
      throw new AppError("INVALID_CONSTANT_TYPE");
    }
    const rows = await this.repository.FindActiveByType(value);
    return AppConstantMapper.ToViewList(rows);
  }

  SaveValidation(dto: AppConstantSaveDto): string | null {
    if (!dto.type) {
      return "INVALID_CONSTANT_TYPE";
    }
    if (!dto.code) {
      return "INVALID_CONSTANT_CODE";
    }
    if (dto.id && dto.id !== `${dto.type}_${dto.code}`) {
      return "INVALID_CONSTANT_ID";
    }
    return null;
  }

  async SaveService(dto: AppConstantSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const invalid = this.SaveValidation(dto);
      if (invalid) {
        throw new AppError(invalid);
      }
      const fromDto = AppConstantMapper.FromDto(dto);
      const found = await this.repository.FindById(fromDto.id);
      const existing = found ?? null;
      const merged = { ...(existing ?? {}), ...fromDto } as AppConstantEntity;
      const isNew = !existing;
      const audited = this.AuditUpdate(merged, isNew);
      const entity = await this.repository.Save(audited, isNew);
      log.info(`Saved app constant: ${entity.id}`);
      return AppConstantMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save app constant: ${error}`);
      throw error;
    }
  }

  async SearchService(input: AppConstantSearchDto) {
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const data = AppConstantMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }
}
