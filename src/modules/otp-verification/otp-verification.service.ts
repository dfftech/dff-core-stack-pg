import { AppUUID4 } from "dff-util";
import { logger, session_user } from "shared-lib-pg";
import type {
  CheckOtpDto,
  OtpVerificationSaveDto,
  OtpVerificationSearchDto,
  OtpVerificationView,
  VerifyOtpDto,
} from "./otp-verification.dto.ts";
import type { OtpVerificationEntity } from "./otp-verification.entity.ts";
import { OtpVerificationMapper } from "./otp-verification.mapper.ts";
import type { OtpVerificationRepository } from "./otp-verification.repository.ts";

const OTP_EXPIRY_MINUTES = 5;

export type VerifyOtpResult = { verified: boolean; message: string };

export type CheckOtpResult = { exists: boolean; expired: boolean; verified: boolean; message: string };

export class OtpVerificationService {
  private readonly repository: OtpVerificationRepository;

  constructor(repository: OtpVerificationRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: OtpVerificationEntity, isNew: boolean): OtpVerificationEntity {
    const user = session_user();
    const now = new Date();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created } as OtpVerificationEntity;
  }

  generateOtp(): string {
    const code = Math.floor(100000 + Math.random() * 900000);
    return code.toString();
  }

  isExpired(createdAt: Date): boolean {
    const createdDate = new Date(createdAt);
    const diffMinutes = (Date.now() - createdDate.getTime()) / (1000 * 60);
    return diffMinutes > OTP_EXPIRY_MINUTES;
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) return null;
    return OtpVerificationMapper.ToPublicView(entity);
  }

  async FindEntityById(id: string): Promise<OtpVerificationEntity | null> {
    const entity = await this.repository.FindById(id);
    return entity ?? null;
  }

  async GetOtpService(id: string): Promise<OtpVerificationView | null> {
    const entity = await this.FindEntityById(id);
    if (!entity) return null;
    return OtpVerificationMapper.ToView(entity);
  }

  async SaveService(dto: OtpVerificationSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const id = dto.id || AppUUID4();
      const otp = dto.otp || this.generateOtp();
      const isVerified = dto.isVerified ?? false;
      const values = { id, uid: dto.uid, otp, isVerified };
      let entity = OtpVerificationMapper.FromValues(values);
      const found = await this.repository.FindById(entity.id);
      const existing = found ?? null;
      const merged = { ...(existing ?? {}), ...entity } as OtpVerificationEntity;
      entity = this.AuditUpdate(merged, !existing);
      entity = await this.repository.Save(entity, !!existing);
      log.info(`Saved otp: ${entity.id}`);
      return OtpVerificationMapper.ToPublicView(entity);
    } catch (error) {
      log.error(`Failed to save otp: ${error}`);
      throw error;
    }
  }

  async CreateOtpService(dto: OtpVerificationSaveDto): Promise<(OtpVerificationSaveDto & { id: string; otp: string }) | null> {
    const values = { uid: dto.uid, otp: dto.otp, isVerified: false };
    const result = await this.SaveService(values);
    const savedId = (result as { id: string }).id;
    const row = await this.FindEntityById(savedId);
    return row ? (OtpVerificationMapper.ToView(row) as unknown as OtpVerificationSaveDto & { id: string; otp: string }) : null;
  }

  async VerifyOtpService(dto: VerifyOtpDto): Promise<VerifyOtpResult> {
    const log = logger();
    const record = await this.FindEntityById(dto.id);
    if (!record) return { verified: false, message: "OTP not found" };
    if (record.uid !== dto.uid) return { verified: false, message: "OTP uid mismatch" };
    if (record.is_verified) return { verified: false, message: "OTP already verified" };
    if (this.isExpired(record.created_at)) return { verified: false, message: "OTP expired" };
    if (record.otp !== dto.otp) return { verified: false, message: "Invalid OTP" };

    const verifiedRecord = { ...record, is_verified: true } as OtpVerificationEntity;
    const entity = this.AuditUpdate(verifiedRecord, false);
    await this.repository.Update(entity);

    const logData = { id: dto.id };
    log.info("OTP verified", logData);
    return { verified: true, message: "OTP verified successfully" };
  }

  async CheckOtpService(dto: CheckOtpDto): Promise<CheckOtpResult> {
    const record = await this.FindEntityById(dto.id);
    if (!record) {
      return { exists: false, expired: false, verified: false, message: "OTP not found" };
    }

    const expired = this.isExpired(record.created_at);
    return {
      exists: true,
      expired,
      verified: record.is_verified,
      message: expired ? "OTP expired" : "OTP is valid",
    };
  }

  async SearchService(input: OtpVerificationSearchDto) {
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(input, limit, skip);
    const data = OtpVerificationMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }
}
