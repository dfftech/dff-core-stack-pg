import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class OtpVerificationDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    uid: t.String(),
    otp: t.Optional(t.String()),
    isVerified: t.Optional(t.Boolean()),
  });

  static readonly VerifySchema = t.Object({
    id: t.String(),
    uid: t.String(),
    otp: t.String(),
  });

  static readonly CheckQuerySchema = t.Object({ id: t.String() });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type OtpVerificationSaveDto = Static<typeof OtpVerificationDto.SaveSchema>;

export type VerifyOtpDto = Static<typeof OtpVerificationDto.VerifySchema>;

export type CheckOtpDto = Static<typeof OtpVerificationDto.CheckQuerySchema>;

export type OtpVerificationSearchDto = Static<typeof OtpVerificationDto.SearchSchema>;

export type OtpVerificationIdParams = Static<typeof OtpVerificationDto.IdParamsSchema>;

export type OtpVerificationView = {
  id: string;
  uid: string;
  otp: string;
  isVerified: boolean;
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
  updatedBy: string;
};
