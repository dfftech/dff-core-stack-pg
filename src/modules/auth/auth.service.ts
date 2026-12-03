import { AppCodeByType, ConstKeys, ConstMessages, EncodeBase64, type RequestBodyType } from "dff-util";
import { logger, session_user, toViewMapper } from "shared-lib-pg";
import { settingText } from "../../shared/app-settings.ts";
import type { AppSettingService } from "../app-setting/app-setting.service.ts";
import { JwtService } from "../jwt/jwt.service.ts";
import type { MailService } from "../mail/mail.service.ts";
import type { OtpVerificationService } from "../otp-verification/otp-verification.service.ts";
import type { ProfileHashService } from "../profile-hash/profile-hash.service.ts";
import type { ProfileService } from "../profile/profile.service.ts";
import {
  AuthProps,
  type AuthProfile,
  type AuthSearchDto,
  type ForgotPasswordDto,
  type GoogleSigninRequestDto,
  type ResetPasswordDto,
  type SendOtpDto,
  type SigninDto,
  type SignupDto,
  type VerificationOtpDto,
  type VerifyAccountDto,
} from "./auth.dto.ts";

const DEFAULT_PIC = "https://www.pikpng.com/pngl/m/168-1685824_png-file-transparent-background-person-icon-clipart.png";

const ADMIN_ROLES = ["DEALER_ADMIN", "SUPER_ADMIN", "ADMIN_ADMIN", "TRADER_ADMIN", "RETAILER_ADMIN", "TENANT_ADMIN"];

export type AuthServices = {
  profileService: ProfileService;
  profileHashService: ProfileHashService;
  otpVerificationService: OtpVerificationService;
  mailService: MailService;
  appSettingService: AppSettingService;
};

export class AuthService {
  private readonly profileService: ProfileService;

  private readonly profileHashService: ProfileHashService;

  private readonly otpVerificationService: OtpVerificationService;

  private readonly mailService: MailService;

  private readonly appSettingService: AppSettingService;

  constructor(services: AuthServices) {
    this.profileService = services.profileService;
    this.profileHashService = services.profileHashService;
    this.otpVerificationService = services.otpVerificationService;
    this.mailService = services.mailService;
    this.appSettingService = services.appSettingService;
  }

  async EntityByIdService(id: string) {
    return this.profileService.EntityByIdService(id);
  }

  async SaveService(dto: SignupDto) {
    return this.SignupService(dto);
  }

  async SearchService(input: AuthSearchDto) {
    return this.profileService.SearchService(input);
  }

  GetIdType(userid: string): "email" | "mobile" | "id" {
    if (userid.includes("@")) return "email";
    if (userid.length > 10 && !isNaN(Number(userid))) return "mobile";
    return "id";
  }

  async FindProfileByUserid(userid: string): Promise<AuthProfile | null> {
    const idType = this.GetIdType(userid);
    if (idType === "email") return this.profileService.FindByEmailService(userid) as Promise<AuthProfile | null>;
    if (idType === "mobile") return this.profileService.FindByMobileService(userid) as Promise<AuthProfile | null>;
    const res = await this.profileService.EntityByIdService(userid);
    return (res as AuthProfile | null) ?? null;
  }

  async generateJwtToken(profile: AuthProfile): Promise<string> {
    const log = logger();
    try {
      const session = {
        id: profile.id,
        email: profile.email,
        mobile: profile.mobile,
        name: profile.name,
        roles: profile.roles,
      };
      const jwtToken = JwtService.GenerateToken(session);
      return jwtToken;
    } catch {
      const logData = { userId: profile.id };
      log.error("Failed to generate JWT token", logData);
      throw new Error("Authentication failed");
    }
  }

  async SigninService(dto: SigninDto) {
    const log = logger();
    const attemptData = { userid: dto.userid, provider: dto.provider };
    log.info("Signin attempt", attemptData);

    if (dto.provider?.toLowerCase() === "google") {
      if (!dto.token?.trim()) throw new Error("Google ID token is required");
      const googleDto = { userid: dto.userid, token: dto.token, persona: dto.persona };
      return this.GoogleSignInWithCredential(googleDto);
    }

    if (!dto.password?.trim()) throw new Error(ConstMessages.INVALID_CREDENTIALS);

    const profile = await this.FindProfileByUserid(dto.userid);
    if (!profile) throw new Error(AuthProps.USER_NOT_FOUND);
    if (!profile.active) throw new Error(AuthProps.USER_NOT_ACTIVE);

    const ok = await this.profileHashService.VerifyPasswordService(profile.id, dto.password);
    if (!ok) throw new Error(ConstMessages.INVALID_CREDENTIALS);

    const jwtToken = await this.generateJwtToken(profile);
    const successData = { userid: dto.userid };
    log.info("Signin successful", successData);
    const view = { ...profile, token: jwtToken };
    return toViewMapper(view);
  }

  async SignupService(dto: SignupDto) {
    const log = logger();
    const attemptData = { userid: dto.userid, persona: dto.persona };
    log.info("Signup attempt", attemptData);

    const existing = await this.FindProfileByUserid(dto.userid);
    if (existing?.active) throw new Error(AuthProps.USER_ALREADY_EXISTS);

    const idType = this.GetIdType(dto.userid);
    const profileId = existing?.id || dto.id || AppCodeByType(dto.name);
    const profileDto = {
      id: profileId,
      name: dto.name || existing?.name || "-",
      nameLang: { "en-US": dto.name || "-" },
      email: idType === "email" ? dto.userid : dto.email || existing?.email || "-",
      mobile: idType === "mobile" ? dto.userid : dto.mobile || existing?.mobile || "-",
      telCode: dto.telCode || "-",
      pic: dto.pic || DEFAULT_PIC,
      persona: dto.persona || "user",
      roles: ["DEFAULT_ROLE"],
      active: false,
      isEmailVerified: false,
      isMobileVerified: false,
      password: dto.password,
      provider: dto.provider || "password",
    };
    const saved = await this.profileService.SaveService(profileDto);

    const profile = saved as unknown as AuthProfile;
    const otpOptions = { lang: dto.lang?.[0], templateId: "otp-email" };
    const otpRes = await this.issueOtp(dto.userid, profile.name, otpOptions);
    const createdData = { id: profile.id, otpId: otpRes?.id };
    log.info("User created", createdData);
    return {
      message: AuthProps.SIGNUP_SUCCESSFULLY,
      otpId: otpRes?.id,
      uid: dto.userid,
      id: profile.id,
      active: false,
    };
  }

  async SendAuthMail(to: string, templateId: string, lang: string | undefined, data: RequestBodyType) {
    if (this.GetIdType(to) !== "email") return;
    const log = logger();
    try {
      const branding = await this.appSettingService.DataByIdService("branding_company");
      const logoUrl = settingText(branding, "logo_url");
      const mailData = { ...(logoUrl ? { logoUrl } : {}), ...data };
      const mailInput = { templateId, lang: lang || "en-US", to, data: mailData };
      await this.mailService.SendService(mailInput);
    } catch (error) {
      log.error(`Auth mail failed (${templateId}): ${error}`);
    }
  }

  async issueOtp(uid: string, _name?: string, options?: { lang?: string; templateId?: string }) {
    const otpDto = { uid };
    const otpRes = await this.otpVerificationService.CreateOtpService(otpDto);
    if (otpRes?.otp) {
      const mailData = { otp: otpRes.otp };
      await this.SendAuthMail(uid, options?.templateId || "otp-email", options?.lang, mailData);
    }
    return otpRes;
  }

  async ForgotPasswordService(dto: ForgotPasswordDto) {
    const profile = await this.FindProfileByUserid(dto.userid);
    if (!profile) throw new Error(AuthProps.USER_NOT_FOUND);
    const otpOptions = { lang: dto.lang, templateId: "otp-email" };
    const otpRes = await this.issueOtp(dto.userid, profile.name, otpOptions);
    return { otpId: otpRes?.id, uid: dto.userid, message: ConstKeys.EMAIL_SENT };
  }

  async ResetPasswordService(dto: ResetPasswordDto) {
    const checkDto = { id: dto.otpId };
    const otpCheck = await this.otpVerificationService.CheckOtpService(checkDto);
    if (!otpCheck.exists || !otpCheck.verified || otpCheck.expired) throw new Error(AuthProps.REVERIFY_OTP);

    const profile = await this.FindProfileByUserid(dto.userid);
    if (!profile) throw new Error(AuthProps.USER_NOT_FOUND);

    const hashDto = { id: profile.id, provider: "password", password: dto.password };
    await this.profileHashService.SaveService(hashDto);
    const mailData = {};
    await this.SendAuthMail(dto.userid, "reset-password-success", undefined, mailData);
    return { message: AuthProps.PASSWORD_RESET_SUCCESSFUL };
  }

  async VerifyAccountService(dto: VerifyAccountDto) {
    const otpRecord = await this.otpVerificationService.GetOtpService(dto.otpId);
    if (!otpRecord || !otpRecord.isVerified) throw new Error(AuthProps.REVERIFY_OTP);

    const profile = await this.FindProfileByUserid(dto.userid);
    if (!profile) throw new Error(AuthProps.USER_NOT_FOUND);

    const idType = this.GetIdType(dto.userid);
    const profileDto = {
      id: profile.id,
      name: profile.name,
      persona: profile.persona,
      email: profile.email,
      mobile: profile.mobile,
      active: true,
      isEmailVerified: idType === "email" ? true : profile.isEmailVerified,
      isMobileVerified: idType === "mobile" ? true : profile.isMobileVerified,
    };
    await this.profileService.SaveService(profileDto);
    return { message: "Account verified successfully", verificationType: idType };
  }

  async VerifyOtpService(dto: VerificationOtpDto) {
    const verifyDto = { id: dto.otpId, uid: dto.uid, otp: dto.otp };
    const verifyResult = await this.otpVerificationService.VerifyOtpService(verifyDto);
    if (!verifyResult.verified) throw new Error(verifyResult.message);

    const profile = await this.FindProfileByUserid(dto.uid);
    if (!profile) throw new Error(AuthProps.USER_NOT_FOUND);

    const idType = this.GetIdType(dto.uid);
    const profileDto = {
      id: profile.id,
      name: profile.name,
      persona: profile.persona,
      email: profile.email,
      mobile: profile.mobile,
      active: true,
      isEmailVerified: idType === "email" ? true : profile.isEmailVerified,
      isMobileVerified: idType === "mobile" ? true : profile.isMobileVerified,
    };
    await this.profileService.SaveService(profileDto);

    if (dto.navigate) {
      const activeProfile = { ...profile, active: true };
      const jwtToken = await this.generateJwtToken(activeProfile);
      return { message: AuthProps.OTP_VERIFIED, uid: dto.uid, otpId: dto.otpId, token: jwtToken, active: true };
    }
    const result = { message: AuthProps.OTP_VERIFIED, uid: dto.uid, otpId: dto.otpId, active: true };
    return toViewMapper(result);
  }

  async SendOtpService(dto: SendOtpDto) {
    const profile = await this.FindProfileByUserid(dto.userid);
    if (!profile) throw new Error(AuthProps.USER_NOT_FOUND);
    const otpOptions = { lang: dto.lang, templateId: "otp-email" };
    const otpRes = await this.issueOtp(dto.userid, profile.name, otpOptions);
    return { message: AuthProps.OTP_SENT, otpId: otpRes?.id, uid: dto.userid };
  }

  decodeGoogleToken(googleToken: string): { email: string; name?: string; picture?: string } {
    const parts = googleToken.split(".");
    if (parts.length < 2) throw new Error("Invalid Google ID token");
    const payloadPart = parts[1] as string;
    const plusPart = payloadPart.replace(/-/g, "+");
    const base64 = plusPart.replace(/_/g, "/");
    const payloadBuffer = Buffer.from(base64, "base64");
    const json = payloadBuffer.toString("utf8");
    const payload = JSON.parse(json) as { email?: string; name?: string; picture?: string };
    if (!payload.email) throw new Error("Google token missing email");
    return { email: payload.email, name: payload.name, picture: payload.picture };
  }

  async GoogleSignInWithCredential(dto: GoogleSigninRequestDto) {
    let payload: { email: string; name?: string; picture?: string };
    try {
      payload = this.decodeGoogleToken(dto.token);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      throw new Error(`Google sign in failed: ${message}`);
    }
    const payloadEmail = payload.email.toLowerCase();
    const userid = dto.userid.toLowerCase();
    if (payloadEmail !== userid) {
      throw new Error(ConstMessages.INVALID_CREDENTIALS);
    }
    const signinDto = {
      email: payload.email,
      name: payload.name || payload.email,
      pic: payload.picture,
      persona: dto.persona || "user",
    };
    return this.GoogleSigninService(signinDto);
  }

  async GoogleSigninService(dto: { email: string; name: string; pic?: string; persona: string }) {
    const log = logger();
    let user = (await this.profileService.FindByEmailService(dto.email)) as AuthProfile | null;
    if (user && !user.active) throw new Error(AuthProps.USER_NOT_ACTIVE);

    if (!user) {
      const password = EncodeBase64(dto.email);
      const profileDto = {
        name: dto.name || dto.email,
        nameLang: { "en-US": dto.name || dto.email },
        email: dto.email,
        mobile: "-",
        telCode: "-",
        pic: dto.pic || DEFAULT_PIC,
        persona: dto.persona,
        roles: ["user"],
        active: true,
        isEmailVerified: true,
        isMobileVerified: false,
        password,
        provider: "google",
      };
      const saved = await this.profileService.SaveService(profileDto);
      user = saved as unknown as AuthProfile;
    }

    const jwtToken = await this.generateJwtToken(user);
    const logData = { email: dto.email };
    log.info("Google signin successful", logData);
    const view = { ...user, token: jwtToken, provider: "google" };
    return toViewMapper(view);
  }

  HasAdminRole(roles: string[]): boolean {
    for (const role of ADMIN_ROLES) {
      if (roles.includes(role)) return true;
    }
    return false;
  }

  async AccountDeleteService(userid: string) {
    const currentUser = session_user();
    const roles: string[] = currentUser?.roles || [];
    const isAdmin = this.HasAdminRole(roles);
    if (!isAdmin && currentUser?.id !== userid) throw { message: ConstKeys.UNAUTHORIZED };

    const profile = await this.FindProfileByUserid(userid);
    if (!profile) throw new Error(AuthProps.USER_NOT_FOUND);

    const values = {
      email: `${profile.email}_${profile.id}_deleted`,
      mobile: `${profile.mobile}_${profile.id}_deleted`,
      active: false,
      roles: ["NONE"],
      updated_at: new Date(),
      updated_by: currentUser?.id ?? "System",
    };
    await this.profileService.UpdateFieldsService(profile.id, values);

    return { message: ConstKeys.DELETED_SUCCESSFULLY };
  }
}
