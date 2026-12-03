import { AppError, logger, session_user } from "shared-lib-pg";
import type { MappingBatchSaveRequest, MappingSaveDto, MappingSearchRequest } from "./mapping.dto.ts";
import type { MappingEntity } from "./mapping.entity.ts";
import { MappingMapper } from "./mapping.mapper.ts";
import type { MappingRepository } from "./mapping.repository.ts";

export class MappingService {
  private readonly repository: MappingRepository;

  constructor(repository: MappingRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: MappingEntity, isNew: boolean): MappingEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created };
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) return null;
    return MappingMapper.ToView(entity);
  }

  SaveValidation(dto: MappingSaveDto): string | null {
    if (!dto.type || !dto.type.trim()) return "INVALID_MAPPING_TYPE";
    if (!dto.entityField || !dto.entityField.trim()) return "INVALID_MAPPING_ENTITY_FIELD";
    return null;
  }

  async SaveService(dto: MappingSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const invalid = this.SaveValidation(dto);
      if (invalid) throw new AppError(invalid);
      const id = dto.id?.trim() || MappingMapper.BuildId(dto);
      const found = await this.repository.FindById(id);
      const existing = found ?? null;
      const inputField = dto.inputField !== undefined ? dto.inputField.trim() || null : existing?.input_field ?? null;
      const compute =
        dto.compute !== undefined ? MappingMapper.NormalizeCompute(dto.compute) : existing?.compute ?? null;
      const merged = {
        ...(existing ?? {}),
        id,
        type: dto.type.trim(),
        entity_field: dto.entityField.trim(),
        input_field: inputField,
        is_required: dto.isRequired ?? existing?.is_required ?? false,
        compute,
        ai_summary: dto.aiSummary ?? existing?.ai_summary ?? null,
        active: dto.active ?? existing?.active ?? true,
      } as MappingEntity;
      const isNew = !existing;
      const audited = this.AuditUpdate(merged, isNew);
      const entity = await this.repository.Save(audited, isNew);
      log.info(`Saved mapping: ${entity.id}`);
      return MappingMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save mapping: ${error}`);
      throw error;
    }
  }

  async BatchSaveService(input: MappingBatchSaveRequest): Promise<Record<string, unknown>[]> {
    const log = logger();
    const items = Array.isArray(input?.items) ? input.items : [];
    if (!items.length) throw new AppError("INVALID_MAPPING_BATCH");
    const results: Record<string, unknown>[] = [];
    for (const item of items) {
      const saved = await this.SaveService(item);
      results.push(saved);
    }
    log.info(`Batch saved mappings: ${results.length}`);
    return results;
  }

  async SearchService(input: MappingSearchRequest) {
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const data = MappingMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }

  async TypeService(type: string): Promise<Record<string, unknown>[]> {
    const text = String(type ?? "");
    const value = text.trim();
    if (!value) throw new AppError("INVALID_MAPPING_TYPE");
    const rows = await this.repository.FindActiveByType(value);
    return MappingMapper.ToViewList(rows);
  }
}
