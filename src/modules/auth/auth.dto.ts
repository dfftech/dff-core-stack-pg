import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class AuthDto {
  static readonly SigninSchema = t.Object({
    userid: t.String(),
    password: t.Optional(t.String()),
    provider: t.String(),
    persona: t.Optional(t.String()),
    token: t.Optional(t.String()),
  });

  static readonly SignupSchema = t.Object({
    id: t.Optional(t.String()),
    userid: t.String(),
    password: t.String(),
    name: t.String(),
    lang: t.Optional(t.Array(t.String())),
    persona: t.String(),
    provider: t.String(),
    email: t.Optional(t.String()),
    mobile: t.Optional(t.String()),
    telCode: t.Optional(t.String()),
    pic: t.Optional(t.String()),
  });

  static readonly ForgotPasswordSchema = t.Object({
    userid: t.String(),
    lang: t.Optional(t.String()),
  });

  static readonly ResetPasswordSchema = t.Object({
    userid: t.String(),
    otpId: t.String(),
    password: t.String(),
  });

  static readonly VerificationOtpSchema = t.Object({
    otp: t.String(),
    otpId: t.String(),
    uid: t.String(),
    navigate: t.Optional(t.Boolean()),
  });

  static readonly VerifyAccountSchema = t.Object({
    userid: t.String(),
    otpId: t.String(),
  });

  static readonly SendOtpSchema = t.Object({
    userid: t.String(),
    lang: t.Optional(t.String()),
  });

  static readonly GoogleSigninSchema = t.Object({
    userid: t.String(),
    token: t.String(),
    persona: t.Optional(t.String()),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type SigninDto = Static<typeof AuthDto.SigninSchema>;

export type SignupDto = Static<typeof AuthDto.SignupSchema>;

export type ForgotPasswordDto = Static<typeof AuthDto.ForgotPasswordSchema>;

export type ResetPasswordDto = Static<typeof AuthDto.ResetPasswordSchema>;

export type VerificationOtpDto = Static<typeof AuthDto.VerificationOtpSchema>;

export type VerifyAccountDto = Static<typeof AuthDto.VerifyAccountSchema>;

export type SendOtpDto = Static<typeof AuthDto.SendOtpSchema>;

export type GoogleSigninRequestDto = Static<typeof AuthDto.GoogleSigninSchema>;

export type AuthSearchDto = Static<typeof AuthDto.SearchSchema>;

export type AuthIdParams = Static<typeof AuthDto.IdParamsSchema>;

export type AuthProfile = {
  id: string;
  name: string;
  nameLang?: Record<string, string>;
  email: string;
  mobile: string;
  persona: string;
  roles: string[];
  active: boolean;
  pic?: string;
  telCode?: string;
  isEmailVerified?: boolean;
  isMobileVerified?: boolean;
  provider?: string;
};

export const AuthProps = {
  SIGNUP_SUCCESSFULLY: "User created successfully. Please verify the OTP to activate your account.",
  USER_ALREADY_EXISTS: "User already exists.",
  USER_NOT_FOUND: "User not found",
  USER_NOT_ACTIVE: "User not active.",
  OTP_SENT: "OTP sent successfully.",
  OTP_VERIFIED: "OTP verified successfully.",
  PASSWORD_RESET_SUCCESSFUL: "Password reset successful.",
  REVERIFY_OTP: "Please reverify OTP.",
};
