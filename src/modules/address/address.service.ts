import { AppError, logger, session_user } from "shared-lib-pg";
import type { AddressSaveDto, AddressSearchDto } from "./address.dto.ts";
import type { AddressEntity } from "./address.entity.ts";
import { AddressMapper } from "./address.mapper.ts";
import type { AddressRepository } from "./address.repository.ts";

export class AddressService {
  private readonly repository: AddressRepository;

  constructor(repository: AddressRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: AddressEntity, isNew: boolean): AddressEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created };
  }

  SaveValidation(dto: AddressSaveDto): string | null {
    const address = String(dto.address || "");
    if (!address.trim()) {
      return "INVALID_ADDRESS";
    }
    const type = String(dto.type || "");
    if (!type.trim()) {
      return "INVALID_ADDRESS_TYPE";
    }
    return null;
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) {
      return null;
    }
    return AddressMapper.ToView(entity);
  }

  async SaveService(dto: AddressSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const invalid = this.SaveValidation(dto);
      if (invalid) {
        throw new AppError(invalid);
      }
      const fromDto = AddressMapper.FromDto(dto);
      const found = await this.repository.FindById(fromDto.id);
      const existing = found ?? null;
      const merged = { ...(existing ?? {}), ...fromDto };
      const isNew = !existing;
      const audited = this.AuditUpdate(merged, isNew);
      const entity = await this.repository.Save(audited, isNew);
      log.info(`Saved address: ${entity.id}`);
      return AddressMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save address: ${error}`);
      throw error;
    }
  }

  async SearchService(input: AddressSearchDto) {
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const data = AddressMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }
}
