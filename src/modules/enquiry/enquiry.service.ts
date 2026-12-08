import { AppCodeByType, RegExp as AppRegExp } from "dff-util";
import { AppError, logger, session_user } from "shared-lib-pg";
import type { EnquirySaveDto, EnquirySearchDto } from "./enquiry.dto.ts";
import type { EnquiryEntity } from "./enquiry.entity.ts";
import { EnquiryMapper } from "./enquiry.mapper.ts";
import type { EnquiryRepository } from "./enquiry.repository.ts";

export class EnquiryService {
  private readonly repository: EnquiryRepository;

  constructor(repository: EnquiryRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: EnquiryEntity, isNew: boolean): EnquiryEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created } as EnquiryEntity;
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) {
      return null;
    }
    return EnquiryMapper.ToView(entity);
  }

  SaveValidation(dto: EnquirySaveDto): string | null {
    if (!dto.name) {
      return "INVALID_ENQUIRY_NAME";
    }
    if (!dto.email || !AppRegExp.EMAIL.test(dto.email)) {
      return "INVALID_ENQUIRY_EMAIL";
    }
    return null;
  }

  async SaveService(dto: EnquirySaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const invalid = this.SaveValidation(dto);
      if (invalid) {
        throw new AppError(invalid);
      }
      const id = dto.id || AppCodeByType(dto.name);
      const found = await this.repository.FindById(id);
      const existing = found ?? null;
      const merged = EnquiryMapper.ToEntity(dto, id, existing);
      const isNew = !existing;
      const audited = this.AuditUpdate(merged, isNew);
      const entity = await this.repository.Save(audited, isNew);
      log.info(`Saved enquiry: ${entity.id}`);
      return EnquiryMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save enquiry: ${error}`);
      throw error;
    }
  }

  async SearchService(input: EnquirySearchDto) {
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const data = EnquiryMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }

  async GetService(type?: string): Promise<Record<string, unknown> | null> {
    const normalized = type?.trim() ? EnquiryMapper.NormalizeType(type) : undefined;
    const entity = await this.repository.FindLatestActive(normalized);
    if (!entity) {
      return null;
    }
    return EnquiryMapper.ToView(entity);
  }
}
