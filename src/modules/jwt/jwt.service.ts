import { JwtService as LibJwtService, readAppConfig } from "shared-lib-pg";

const DEFAULT_SECRET = "API_JWT_SECRET";

const DEFAULT_EXPIRES_IN = 900;

const DEFAULT_MAX_EXPIRES_IN = 36000;

export class JwtService extends LibJwtService {

  static override Secret(): string {
    const config = readAppConfig();
    const secret = config.jwt.secret || DEFAULT_SECRET;
    if (!secret || secret === "-") throw new Error("JWT configuration not available");
    return secret;
  }

  static override ExpiresIn(): number {
    const config = readAppConfig();
    const value = Number(config.jwt.expiresIn);
    return value > 0 ? value : DEFAULT_EXPIRES_IN;
  }

  static override MaxExpiresIn(): number {
    const config = readAppConfig();
    const value = Number(config.jwt.maxExpiresIn);
    return value > 0 ? value : DEFAULT_MAX_EXPIRES_IN;
  }
}
