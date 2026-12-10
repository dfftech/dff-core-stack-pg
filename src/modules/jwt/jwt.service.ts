import { createHmac, timingSafeEqual } from "node:crypto";
import { JwtService as LibJwtService, readAppConfig, type SessionInfo } from "shared-lib-pg";
import { serviceConfig } from "../../config.ts";

const DEFAULT_SECRET = "API_JWT_SECRET";

const DEFAULT_EXPIRES_IN = 900;

const DEFAULT_MAX_EXPIRES_IN = 36000;

/** The exp claim the regenerate reads; the rest of the session is copied into the new token. */
type RegenerableSession = SessionInfo & { exp?: number };

/** True when the HS256 signature of the token was made with the secret. Expiry is not checked here. */
function hasValidSignature(token: string, secret: string): boolean {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return false;
  }
  const [headerPart, payloadPart, signaturePart] = parts;
  try {
    const headerText = Buffer.from(headerPart, "base64url").toString("utf8");
    const header = JSON.parse(headerText) as { alg?: string };
    if (header.alg !== "HS256") {
      return false;
    }
  } catch {
    return false;
  }
  const expected = createHmac("sha256", secret).update(`${headerPart}.${payloadPart}`).digest();
  const given = Buffer.from(signaturePart, "base64url");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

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

  /** Seconds after exp in which a token can still be regenerated (APISIX lifetime_grace_period). */
  static GracePeriod(): number {
    const value = Number(serviceConfig.jwtGracePeriod);
    return value >= 0 ? value : 0;
  }

  /**
   * New token for a session whose token is signed by us, is not older than exp + grace period, and whose
   * session (createdAt) is still within the max session age. The library version only decoded the token,
   * so a hand-made token (any id / roles) came back signed.
   */
  static override RegenerateToken(token: string | undefined, expiresIn?: number): string {
    if (!token) {
      throw new Error("Auth token is not supplied");
    }
    const rawToken = token.replace(/^(bearer|jwt)\s+/i, "").trim();
    const isSigned = hasValidSignature(rawToken, this.Secret());
    if (!isSigned) {
      throw new Error("Token is not valid");
    }
    const session = this.DecodeToken(rawToken) as RegenerableSession;
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (typeof session.exp === "number" && nowSeconds > session.exp + this.GracePeriod()) {
      throw new Error("Token expired: grace period is over");
    }
    // The library checks the max session age (createdAt) and signs a new token; JwtEncode sets a new exp.
    return super.RegenerateToken(rawToken, expiresIn);
  }
}
