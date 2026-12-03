import { AppRandomString } from "dff-util";
import { logger, session_user } from "shared-lib-pg";
import type { UploadFileSaveDto, UploadFileSearchRequest } from "./upload-file.dto.ts";
import type { UploadFileEntity } from "./upload-file.entity.ts";
import { UploadFileMapper } from "./upload-file.mapper.ts";
import type { UploadFileRepository } from "./upload-file.repository.ts";

const ID_SAFE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const RANDOM_SUFFIX_LENGTH = 8;

function sanitizeIdPart(value: string): string {
  const text = (value || "").trim();
  return text.replace(/[^a-zA-Z0-9_-]/g, "_");
}

export class UploadFileService {
  private readonly repository: UploadFileRepository;

  constructor(repository: UploadFileRepository) {
    this.repository = repository;
  }

  BuildId(provider: string, type: string, name: string): string {
    const randomPart = AppRandomString(RANDOM_SUFFIX_LENGTH, ID_SAFE_CHARS);
    const providerPart = sanitizeIdPart(provider);
    const typePart = sanitizeIdPart(type);
    const namePart = sanitizeIdPart(name);
    return [providerPart, typePart, namePart, randomPart].join("-");
  }

  AuditUpdate<T extends Record<string, any>>(data: T, isNew: boolean): T {
    const user = session_user();
    const now = new Date();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...data, updated_at: now, updated_by: by, ...created };
  }

  SaveValidation(dto: UploadFileSaveDto): void {
    if (!dto.name || dto.name.trim() === "") throw new Error("INVALID_NAME");
    if (!dto.url || dto.url.trim() === "") throw new Error("INVALID_URL");
    if (!dto.type || dto.type.trim() === "") throw new Error("INVALID_TYPE");
    if (!dto.provider || dto.provider.trim() === "") throw new Error("INVALID_PROVIDER");
  }

  async SaveService(dto: UploadFileSaveDto): Promise<{ data: Record<string, unknown> }> {
    const log = logger();
    try {
      this.SaveValidation(dto);
      const provider = dto.provider.trim();
      const id = dto.id?.trim() || this.BuildId(provider, dto.type, dto.name);
      const patch = UploadFileMapper.FromDto(dto, id, provider);
      const raw = this.AuditUpdate(patch, true) as UploadFileEntity;
      await this.repository.Insert(raw);
      log.info(`Saved upload-file: ${id}`);
      const data = UploadFileMapper.ToView(raw);
      return { data };
    } catch (error) {
      log.error(`Failed to save upload-file: ${error}`);
      throw error;
    }
  }

  async EntityByIdService(id: string): Promise<{ data: Record<string, unknown> | null }> {
    if (!id?.trim()) throw new Error("INVALID_ID");
    const trimmedId = id.trim();
    const entity = await this.repository.FindById(trimmedId);
    if (!entity) return { data: null };
    const data = UploadFileMapper.ToView(entity);
    return { data };
  }

  async DeleteService(id: string): Promise<{ data: { id: string } }> {
    if (!id?.trim()) throw new Error("INVALID_ID");
    const trimmedId = id.trim();
    await this.repository.Delete(trimmedId);
    return { data: { id } };
  }

  async UpdateStatusService(
    id: string,
    status: string,
    summary?: string | null,
    errorSummary?: string | null,
  ): Promise<{ data: Record<string, unknown> | null }> {
    if (!id?.trim()) throw new Error("INVALID_ID");
    if (!status?.trim()) throw new Error("INVALID_STATUS");
    const trimmedId = id.trim();
    const patch = UploadFileMapper.ToStatusPatch(status, summary, errorSummary);
    const raw = this.AuditUpdate(patch, false);
    await this.repository.Update(trimmedId, raw);
    return this.EntityByIdService(trimmedId);
  }

  async SearchEntitiesService(input: UploadFileSearchRequest) {
    const skipValue = Number(input.skip) || 0;
    const skip = Math.max(0, skipValue);
    const limitValue = Number(input.limit) || 20;
    const atLeastOne = Math.max(1, limitValue);
    const limit = Math.min(100, atLeastOne);
    const rows = await this.repository.Search(input, limit, skip);
    const data = UploadFileMapper.ToViewList(rows);
    return { data, skip, limit };
  }
}
