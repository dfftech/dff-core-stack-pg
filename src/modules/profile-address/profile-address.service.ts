import { AppError, logger, session_user } from "shared-lib-pg";
import type { ProfileAddressSaveDto, ProfileAddressSearchDto } from "./profile-address.dto.ts";
import type { ProfileAddressEntity } from "./profile-address.entity.ts";
import { ProfileAddressMapper } from "./profile-address.mapper.ts";
import type { ProfileAddressRepository } from "./profile-address.repository.ts";

export class ProfileAddressService {
  private readonly repository: ProfileAddressRepository;

  constructor(repository: ProfileAddressRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: ProfileAddressEntity, isNew: boolean): ProfileAddressEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created } as ProfileAddressEntity;
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) return null;
    return ProfileAddressMapper.ToView(entity);
  }

  LinkId(dto: ProfileAddressSaveDto): string {
    const profileText = String(dto.profileId || "");
    const addressText = String(dto.addressId || "");
    const profileId = profileText.trim();
    const addressId = addressText.trim();
    return dto.id?.trim() || `${profileId}-${addressId}`;
  }

  async SaveValidation(dto: ProfileAddressSaveDto): Promise<string | null> {
    const profileText = String(dto.profileId || "");
    if (!profileText.trim()) return "INVALID_PROFILE_ID";
    const addressText = String(dto.addressId || "");
    if (!addressText.trim()) return "INVALID_ADDRESS_ID";

    const addressIdText = String(dto.addressId);
    const addressId = addressIdText.trim();
    const hasAddress = await this.repository.HasAddress(addressId);
    if (!hasAddress) return "ADDRESS_NOT_FOUND";
    return null;
  }

  async SaveService(dto: ProfileAddressSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const invalid = await this.SaveValidation(dto);
      if (invalid) throw new AppError(invalid);

      const id = this.LinkId(dto);
      let entity = ProfileAddressMapper.FromDto(dto, id);
      const found = await this.repository.FindById(entity.id);
      const existing = found ?? null;
      const merged = { ...(existing ?? {}), ...entity } as ProfileAddressEntity;
      entity = this.AuditUpdate(merged, !existing);
      entity = await this.repository.Save(entity, !!existing);
      log.info(`Saved profile address: ${entity.id}`);
      return ProfileAddressMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save profile address: ${error}`);
      throw error;
    }
  }

  async SearchService(input: ProfileAddressSearchDto) {
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const data = ProfileAddressMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }
}
