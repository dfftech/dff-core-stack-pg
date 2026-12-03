import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import {
  OtpVerificationDto,
  type CheckOtpDto,
  type OtpVerificationIdParams,
  type OtpVerificationSaveDto,
  type OtpVerificationSearchDto,
  type VerifyOtpDto,
} from "./otp-verification.dto.ts";
import type { OtpVerificationService } from "./otp-verification.service.ts";

export class OtpVerificationController {
  private readonly service: OtpVerificationService;

  constructor(service: OtpVerificationService) {
    this.service = service;
  }

  async SaveOtpVerification(context: { body: OtpVerificationSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchOtpVerifications(context: { body: OtpVerificationSearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdOtpVerification(context: { params: OtpVerificationIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async VerifyOtp(context: { body: VerifyOtpDto }): Promise<ResponseType> {
    const data = await this.service.VerifyOtpService(context.body);
    return { data };
  }

  async CheckOtp(context: { query: CheckOtpDto }): Promise<ResponseType> {
    const data = await this.service.CheckOtpService(context.query);
    return { data };
  }

  register(app: Elysia): void {
    const saveOtpVerification = this.SaveOtpVerification.bind(this);
    const searchOtpVerifications = this.SearchOtpVerifications.bind(this);
    const entityByIdOtpVerification = this.EntityByIdOtpVerification.bind(this);
    const verifyOtp = this.VerifyOtp.bind(this);
    const checkOtp = this.CheckOtp.bind(this);
    const saveOptions = { body: OtpVerificationDto.SaveSchema };
    const searchOptions = { body: OtpVerificationDto.SearchSchema };
    const entityOptions = { params: OtpVerificationDto.IdParamsSchema };
    const verifyOptions = { body: OtpVerificationDto.VerifySchema };
    const checkOptions = { query: OtpVerificationDto.CheckQuerySchema };
    app.post("/otp-verification-save", saveOptions, saveOtpVerification);
    app.post("/otp-verification-search", searchOptions, searchOtpVerifications);
    app.get("/otp-verification-entity/:id", entityOptions, entityByIdOtpVerification);
    app.post("/otp-verification-verify", verifyOptions, verifyOtp);
    app.get("/otp-verify-check", checkOptions, checkOtp);
  }
}
