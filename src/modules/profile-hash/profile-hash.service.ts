import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { DecodeBase64 } from "dff-util";
import { logger, session_user } from "shared-lib-pg";
import { serviceConfig } from "../../config.ts";
import type { ProfileHashSaveDto, ProfileHashSearchDto } from "./profile-hash.dto.ts";
import type { ProfileHashEntity } from "./profile-hash.entity.ts";
import { ProfileHashMapper } from "./profile-hash.mapper.ts";
import type { ProfileHashRepository } from "./profile-hash.repository.ts";

const DEFAULT_KEY = "7e0a0ef142de22eb787b5001b36f188f3e7378abf250fc87bf38a4bda197236e";

function encryptKey(): string {
  return serviceConfig.encryptKey || DEFAULT_KEY;
}

function encryptPassword(plain: string): { hash_data: string; hash_salt: string } {
  const iv = randomBytes(16);
  const keyHex = encryptKey();
  const key = Buffer.from(keyHex, "hex");
  const cipher = createCipheriv("aes-256-cbc", key, iv);
  let encrypted = cipher.update(plain, "utf8", "hex");
  encrypted += cipher.final("hex");
  return { hash_salt: iv.toString("hex"), hash_data: encrypted };
}

function decryptPassword(hashSalt: string, hashData: string): string {
  const keyHex = encryptKey();
  const key = Buffer.from(keyHex, "hex");
  const iv = Buffer.from(hashSalt, "hex");
  const decipher = createDecipheriv("aes-256-cbc", key, iv);
  let decrypted = decipher.update(hashData, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

export class ProfileHashService {
  private readonly repository: ProfileHashRepository;

  constructor(repository: ProfileHashRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: ProfileHashEntity, isNew: boolean): ProfileHashEntity {
    const user = session_user();
    const now = new Date();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created } as ProfileHashEntity;
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) return null;
    return ProfileHashMapper.ToView(entity);
  }

  async SaveValidation(dto: ProfileHashSaveDto, entity: ProfileHashEntity): Promise<ProfileHashEntity> {
    if (!entity.id) throw new Error("INVALID_PROFILE_HASH_ID");
    if (!entity.provider) entity.provider = "password";
    if (dto.updatedAt) {
      const existing = await this.repository.FindById(entity.id);
      if (existing?.updated_at) {
        const dtoDate = new Date(dto.updatedAt);
        const existingDate = new Date(existing.updated_at);
        if (dtoDate.toISOString() !== existingDate.toISOString()) {
          throw new Error("updated already exists");
        }
      }
    }
    return entity;
  }

  async ApplyPassword(dto: ProfileHashSaveDto, entity: ProfileHashEntity): Promise<ProfileHashEntity> {
    if (!dto.password) return entity;
    const plain = DecodeBase64(dto.password);
    const hashed = encryptPassword(plain);
    return { ...entity, ...hashed };
  }

  async SaveService(dto: ProfileHashSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      let entity = ProfileHashMapper.FromDto(dto);
      const found = await this.repository.FindById(entity.id);
      const existing = found ?? null;
      entity = { ...(existing ?? {}), ...entity } as ProfileHashEntity;
      entity = await this.ApplyPassword(dto, entity);
      entity = this.AuditUpdate(entity, !existing);
      entity = await this.SaveValidation(dto, entity);
      entity = await this.UpsertHash(entity, !!existing);
      log.info(`Saved profile hash: ${entity.id}`);
      return ProfileHashMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save profile hash: ${error}`);
      throw error;
    }
  }

  async UpsertHash(entity: ProfileHashEntity, isUpdate: boolean): Promise<ProfileHashEntity> {
    return this.repository.Save(entity, isUpdate);
  }

  async SearchService(input: ProfileHashSearchDto) {
    const log = logger();
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const logData = { total: page.total };
    log.info("Searched profile hashes", logData);
    const data = ProfileHashMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }

  async VerifyPasswordService(id: string, passwordBase64: string): Promise<boolean> {
    const row = await this.repository.FindById(id);
    if (!row?.hash_data || !row?.hash_salt) return false;

    const plain = DecodeBase64(passwordBase64);
    try {
      return decryptPassword(row.hash_salt, row.hash_data) === plain;
    } catch {
      const md5Hash = createHash("md5");
      const md5Input = plain + row.hash_salt;
      md5Hash.update(md5Input);
      const md5 = md5Hash.digest("hex");
      return md5 === row.hash_data;
    }
  }
}
