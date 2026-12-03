import { AppCodeByType } from "dff-util";
import { AppError, logger, session_user } from "shared-lib-pg";
import type { ProfileHashService } from "../profile-hash/profile-hash.service.ts";
import type { ProfileRoleDto, ProfileRoleSearchDto, ProfileSaveDto, ProfileSearchDto } from "./profile.dto.ts";
import type { ProfileEntity } from "./profile.entity.ts";
import { ProfileMapper } from "./profile.mapper.ts";
import type { ProfileRepository } from "./profile.repository.ts";

export class ProfileService {
  private readonly repository: ProfileRepository;

  private readonly profileHashService: ProfileHashService;

  constructor(repository: ProfileRepository, profileHashService: ProfileHashService) {
    this.repository = repository;
    this.profileHashService = profileHashService;
  }

  AuditUpdate(entity: ProfileEntity, isNew: boolean): ProfileEntity {
    const user = session_user();
    const now = new Date();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created } as ProfileEntity;
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) return null;
    return ProfileMapper.ToView(entity);
  }

  async FindByEmailService(email: string): Promise<ProfileSaveDto | null> {
    const entity = await this.repository.FindByEmail(email);
    return entity ? (ProfileMapper.ToView(entity) as ProfileSaveDto) : null;
  }

  async FindByMobileService(mobile: string): Promise<ProfileSaveDto | null> {
    const entity = await this.repository.FindByMobile(mobile);
    return entity ? (ProfileMapper.ToView(entity) as ProfileSaveDto) : null;
  }

  async SaveValidation(dto: ProfileSaveDto, entity: ProfileEntity, existing: ProfileEntity | null): Promise<ProfileEntity> {
    if (!entity.name) throw new Error("INVALID_PROFILE_NAME");
    if (!entity.persona) throw new Error("INVALID_PROFILE_PERSONA");
    if (dto.email) {
      const byEmail = await this.FindByEmailService(dto.email);
      if (byEmail && byEmail.id !== existing?.id) throw new Error("Email already exists");
    }
    if (dto.mobile) {
      const byMobile = await this.FindByMobileService(dto.mobile);
      if (byMobile && byMobile.id !== existing?.id) throw new Error("Mobile already exists");
    }
    if (dto.updatedAt && existing?.updated_at) {
      const dtoDate = new Date(dto.updatedAt);
      const existingDate = new Date(existing.updated_at);
      if (dtoDate.toISOString() !== existingDate.toISOString()) {
        throw new Error("updated already exists");
      }
    }
    return entity;
  }

  applyDefaults(entity: ProfileEntity, dto: ProfileSaveDto): ProfileEntity {
    return {
      ...entity,
      active: entity.active ?? true,
      name_lang: entity.name_lang ?? { "en-US": dto.name },
      pic: entity.pic ?? "",
      email: entity.email ?? "",
      mobile: entity.mobile ?? "",
      tel_code: entity.tel_code ?? "",
      is_email_verified: entity.is_email_verified ?? false,
      is_mobile_verified: entity.is_mobile_verified ?? false,
      roles: entity.roles ?? [],
      is_archived: entity.is_archived ?? false,
    } as ProfileEntity;
  }

  async SaveService(dto: ProfileSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const { password, provider, ...profileDto } = dto;
      let entity = ProfileMapper.FromDto(profileDto);
      if (!entity.id) {
        const codeSource = dto.email || dto.mobile || dto.nameLang?.["en-US"] || dto.name;
        entity.id = AppCodeByType(codeSource);
      }
      const found = await this.repository.FindById(entity.id);
      const existing = found ?? null;
      const merged = { ...(existing ?? {}), ...entity } as ProfileEntity;
      entity = this.applyDefaults(merged, dto);
      entity = this.AuditUpdate(entity, !existing);
      entity = await this.SaveValidation(dto, entity, existing);
      entity = await this.UpsertProfile(entity, !!existing);
      if (password) {
        const hashDto = { id: entity.id, provider: provider || "password", password };
        await this.profileHashService.SaveService(hashDto);
      }
      log.info(`Saved profile: ${entity.id}`);
      return ProfileMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save profile: ${error}`);
      throw error;
    }
  }

  async UpsertProfile(entity: ProfileEntity, isUpdate: boolean): Promise<ProfileEntity> {
    return this.repository.Save(entity, isUpdate);
  }

  async UpdateFieldsService(id: string, values: Partial<ProfileEntity>): Promise<void> {
    await this.repository.UpdateFields(id, values);
  }

  async SearchService(input: ProfileSearchDto) {
    const log = logger();
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const logData = { total: page.total };
    log.info("Searched profiles", logData);
    const data = ProfileMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }

  async SearchByRoleService(input: ProfileRoleSearchDto): Promise<Record<string, unknown>[]> {
    const log = logger();
    const roleId = String(input.roleId || "").trim();
    if (!roleId) throw new AppError("INVALID_ROLE_ID");

    const rows = await this.repository.SearchByRole(roleId);

    const logData = { roleId, total: rows.length };
    log.info("Searched profiles by role", logData);
    return ProfileMapper.ToViewList(rows);
  }

  async AddRoleService(dto: ProfileRoleDto): Promise<Record<string, unknown>> {
    const log = logger();
    const profileId = String(dto.profileId || "").trim();
    const roleId = String(dto.roleId || "").trim();
    if (!profileId) throw new AppError("INVALID_PROFILE_ID");
    if (!roleId) throw new AppError("INVALID_ROLE_ID");

    const existing = await this.repository.FindActiveById(profileId);
    if (!existing) throw new AppError("PROFILE_NOT_FOUND");

    const currentRoles = existing.roles ?? [];
    if (!currentRoles.includes(roleId)) {
      let entity = { ...existing, roles: [...currentRoles, roleId] } as ProfileEntity;
      entity = this.AuditUpdate(entity, false);
      await this.repository.UpdateFields(profileId, entity);
      const logData = { profileId, roleId };
      log.info("Added role to profile", logData);
      return ProfileMapper.ToView(entity);
    }
    return ProfileMapper.ToView(existing);
  }

  async DeleteRoleService(dto: ProfileRoleDto): Promise<Record<string, unknown>> {
    const log = logger();
    const profileId = String(dto.profileId || "").trim();
    const roleId = String(dto.roleId || "").trim();
    if (!profileId) throw new AppError("INVALID_PROFILE_ID");
    if (!roleId) throw new AppError("INVALID_ROLE_ID");

    const existing = await this.repository.FindActiveById(profileId);
    if (!existing) throw new AppError("PROFILE_NOT_FOUND");

    const currentRoles = existing.roles ?? [];
    const roles: string[] = [];
    for (const role of currentRoles) {
      if (role !== roleId) {
        roles.push(role);
      }
    }
    let entity = { ...existing, roles } as ProfileEntity;
    entity = this.AuditUpdate(entity, false);
    await this.repository.UpdateFields(profileId, entity);
    const logData = { profileId, roleId };
    log.info("Removed role from profile", logData);
    return ProfileMapper.ToView(entity);
  }
}
