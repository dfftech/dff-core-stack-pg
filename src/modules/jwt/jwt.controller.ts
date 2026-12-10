import { ConstKeys, type ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { AppError, LOADED_SUCCESSFULLY, token } from "shared-lib-pg";
import {
  JwtDto,
  type GenerateTokenRequest,
  type GenerateTokenResponse,
  type RegenerateTokenResponse,
  type VerifyTokenRequest,
  type VerifyTokenResponse,
} from "./jwt.dto.ts";
import { JwtService } from "./jwt.service.ts";
import { setTokenCookie, type CookieJar } from "../../shared/token-cookie.ts";

function toExpiresAt(exp?: number): string | undefined {
  if (!exp) return undefined;
  const expiresDate = new Date(exp * 1000);
  return expiresDate.toISOString();
}

export class JwtController {

  BuildValidVerify(jwtToken: string): VerifyTokenResponse {
    const session = JwtService.VerifyToken(jwtToken);
    const now = new Date();
    return {
      valid: true,
      session,
      currentTime: now.toISOString(),
      createdAt: session.createdAt,
      expiresAt: toExpiresAt(session.exp),
      regenerationExpiresAt: JwtService.MaxExpiresAt(session.createdAt),
    };
  }

  BuildInvalidVerify(jwtToken: string): VerifyTokenResponse {
    let createdAt: string | undefined;
    let expiresAt: string | undefined;
    let regenerationExpiresAt: string | undefined;
    try {
      const session = JwtService.DecodeToken(jwtToken);
      createdAt = session.createdAt;
      expiresAt = toExpiresAt(session.exp);
      regenerationExpiresAt = session.createdAt ? JwtService.MaxExpiresAt(session.createdAt) : undefined;
    } catch {}
    const now = new Date();
    return {
      valid: false,
      session: null,
      currentTime: now.toISOString(),
      createdAt,
      expiresAt,
      regenerationExpiresAt,
    };
  }

  async GenerateToken(context: { body: GenerateTokenRequest }): Promise<ResponseType> {
    const expiresIn = context.body.expiresIn ?? JwtService.ExpiresIn();
    const jwtToken = ConstKeys.INVALID_TOKEN;
    const createdDate = new Date();
    const createdAt = createdDate.toISOString();
    const currentDate = new Date();
    const data: GenerateTokenResponse = {
      token: jwtToken,
      currentTime: currentDate.toISOString(),
      createdAt,
      expiresAt: JwtService.ExpiresAt(expiresIn),
      regenerationExpiresAt: JwtService.MaxExpiresAt(createdAt),
    };
    return { data, status: LOADED_SUCCESSFULLY };
  }

  async VerifyToken(context: { body: VerifyTokenRequest }): Promise<ResponseType> {
    let data: VerifyTokenResponse;
    try {
      data = this.BuildValidVerify(context.body.token);
    } catch {
      data = this.BuildInvalidVerify(context.body.token);
    }
    return { data, status: LOADED_SUCCESSFULLY };
  }

  /**
   * GET /jwt-regenerate: new token for the request token (cookie first, else Authorization) when it is signed by us
   * and not past exp + grace period. The new token is also set as the HttpOnly cookie, so cookie and Bearer stay equal.
   */
  async RegenerateToken(context: { cookie: CookieJar }): Promise<ResponseType> {
    const jwtToken = token();
    let newToken: string;
    try {
      newToken = JwtService.RegenerateToken(jwtToken);
    } catch {
      // Missing, forged, past the grace period or past the max session age: the web app logs out on 401.
      throw new AppError(ConstKeys.UNAUTHORIZED, 401);
    }
    const session = JwtService.DecodeToken(newToken);
    const expiresIn = JwtService.ExpiresIn();
    const cookieMaxAge = expiresIn + JwtService.GracePeriod();
    setTokenCookie(context.cookie, newToken, cookieMaxAge);
    const now = new Date();
    const data: RegenerateTokenResponse = {
      token: newToken,
      currentTime: now.toISOString(),
      createdAt: session.createdAt,
      expiresAt: JwtService.ExpiresAt(expiresIn),
      regenerationExpiresAt: JwtService.MaxExpiresAt(session.createdAt),
    };
    return { data, status: LOADED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const generateToken = this.GenerateToken.bind(this);
    const verifyToken = this.VerifyToken.bind(this);
    const regenerateToken = this.RegenerateToken.bind(this);
    const generateOptions = { body: JwtDto.GenerateSchema };
    const verifyOptions = { body: JwtDto.VerifySchema };
    app.post("/jwt-generate", generateOptions, generateToken);
    app.post("/jwt-verify", verifyOptions, verifyToken);
    app.get("/jwt-regenerate", regenerateToken);
  }
}
