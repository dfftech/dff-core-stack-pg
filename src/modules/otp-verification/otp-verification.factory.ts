import type { Database } from "shared-lib-pg";
import { OtpVerificationRepository } from "./otp-verification.repository.ts";
import { OtpVerificationService } from "./otp-verification.service.ts";

export function buildOtpVerificationService(database: Database): OtpVerificationService {
  const repository = new OtpVerificationRepository(database);
  return new OtpVerificationService(repository);
}
