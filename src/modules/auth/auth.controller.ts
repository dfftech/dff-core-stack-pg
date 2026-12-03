import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import {
  AuthDto,
  type AuthIdParams,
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
import type { AuthService } from "./auth.service.ts";

export class AuthController {
  private readonly service: AuthService;

  constructor(service: AuthService) {
    this.service = service;
  }

  async SaveAuth(context: { body: SignupDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchAuths(context: { body: AuthSearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdAuth(context: { params: AuthIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async Signin(context: { body: SigninDto }): Promise<ResponseType> {
    const data = await this.service.SigninService(context.body);
    return { data };
  }

  async Signup(context: { body: SignupDto }): Promise<ResponseType> {
    const data = await this.service.SignupService(context.body);
    return { data };
  }

  async GoogleSignin(context: { body: GoogleSigninRequestDto }): Promise<ResponseType> {
    const data = await this.service.GoogleSignInWithCredential(context.body);
    return { data };
  }

  async ForgotPassword(context: { body: ForgotPasswordDto }): Promise<ResponseType> {
    const data = await this.service.ForgotPasswordService(context.body);
    return { data };
  }

  async VerifyOtp(context: { body: VerificationOtpDto }): Promise<ResponseType> {
    const data = await this.service.VerifyOtpService(context.body);
    return { data };
  }

  async ResetPassword(context: { body: ResetPasswordDto }): Promise<ResponseType> {
    const data = await this.service.ResetPasswordService(context.body);
    return { data };
  }

  async VerifyAccount(context: { body: VerifyAccountDto }): Promise<ResponseType> {
    const data = await this.service.VerifyAccountService(context.body);
    return { data };
  }

  async SendOtp(context: { body: SendOtpDto }): Promise<ResponseType> {
    const data = await this.service.SendOtpService(context.body);
    return { data };
  }

  register(app: Elysia): void {
    const saveAuth = this.SaveAuth.bind(this);
    const searchAuths = this.SearchAuths.bind(this);
    const entityByIdAuth = this.EntityByIdAuth.bind(this);
    const signin = this.Signin.bind(this);
    const signup = this.Signup.bind(this);
    const googleSignin = this.GoogleSignin.bind(this);
    const forgotPassword = this.ForgotPassword.bind(this);
    const verifyOtp = this.VerifyOtp.bind(this);
    const resetPassword = this.ResetPassword.bind(this);
    const verifyAccount = this.VerifyAccount.bind(this);
    const sendOtp = this.SendOtp.bind(this);
    const signupOptions = { body: AuthDto.SignupSchema };
    const searchOptions = { body: AuthDto.SearchSchema };
    const entityOptions = { params: AuthDto.IdParamsSchema };
    const signinOptions = { body: AuthDto.SigninSchema };
    const googleSigninOptions = { body: AuthDto.GoogleSigninSchema };
    const forgotPasswordOptions = { body: AuthDto.ForgotPasswordSchema };
    const verifyOtpOptions = { body: AuthDto.VerificationOtpSchema };
    const resetPasswordOptions = { body: AuthDto.ResetPasswordSchema };
    const verifyAccountOptions = { body: AuthDto.VerifyAccountSchema };
    const sendOtpOptions = { body: AuthDto.SendOtpSchema };
    app.post("/auth-save", signupOptions, saveAuth);
    app.post("/auth-search", searchOptions, searchAuths);
    app.get("/auth-entity/:id", entityOptions, entityByIdAuth);
    app.post("/auth-signin", signinOptions, signin);
    app.post("/auth-signup", signupOptions, signup);
    app.post("/auth-google-signin", googleSigninOptions, googleSignin);
    app.post("/auth-forgot-password", forgotPasswordOptions, forgotPassword);
    app.post("/auth-verify-otp", verifyOtpOptions, verifyOtp);
    app.post("/auth-reset-password", resetPasswordOptions, resetPassword);
    app.post("/auth-verify-account", verifyAccountOptions, verifyAccount);
    app.post("/auth-send-otp", sendOtpOptions, sendOtp);
  }
}
