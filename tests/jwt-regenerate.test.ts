// jwt-regenerate.test.ts
// JwtService.RegenerateToken: only our own signed tokens, only up to exp + grace period, only within the max session age.
import { beforeAll, describe, expect, it } from "bun:test";
import { JwtEncode } from "dff-util";
import { setAppConfig } from "shared-lib-pg";
import { appConfig, serviceConfig } from "../src/config.ts";
import { JwtService } from "../src/modules/jwt/jwt.service.ts";

const SECRET = "test-secret-for-regenerate";

function makeToken(expOffsetSeconds: number, createdAgoSeconds: number, secret: string = SECRET): string {
  const createdDate = new Date(Date.now() - createdAgoSeconds * 1000);
  const session = { id: "USER_1", roles: ["ADMIN"], key: "botnbolt_jwt_key", createdAt: createdDate.toISOString() };
  return JwtEncode(session, secret, expOffsetSeconds);
}

function readExp(token: string): number {
  const payload = JwtService.DecodeToken(token) as { exp: number };
  return payload.exp;
}

beforeAll(() => {
  setAppConfig({ ...appConfig, jwt: { ...appConfig.jwt, secret: SECRET, expiresIn: 900, maxExpiresIn: 36_000 } });
  serviceConfig.jwtGracePeriod = 900;
});

describe("JwtService.RegenerateToken", () => {
  it("renews a token that is still valid", () => {
    const fresh = JwtService.RegenerateToken(makeToken(60, 840));
    expect(readExp(fresh)).toBeGreaterThan(Math.floor(Date.now() / 1000) + 890);
  });

  it("renews an expired token inside the grace period", () => {
    const expiredFiveMinutes = makeToken(-300, 1200);
    const fresh = JwtService.RegenerateToken(`Bearer ${expiredFiveMinutes}`);
    expect(JwtService.IsValid(fresh)).toBe(true);
  });

  it("refuses a token past exp + grace period", () => {
    const expiredTwentyMinutes = makeToken(-1200, 2100);
    expect(() => JwtService.RegenerateToken(expiredTwentyMinutes)).toThrow("grace period");
  });

  it("refuses a session older than the max session age", () => {
    const oldSession = makeToken(-60, 36_100);
    expect(() => JwtService.RegenerateToken(oldSession)).toThrow("max token age");
  });

  it("refuses a token signed with another secret", () => {
    const forged = makeToken(60, 10, "attacker-secret");
    expect(() => JwtService.RegenerateToken(forged)).toThrow("not valid");
  });

  it("refuses an edited payload", () => {
    const [header, , signature] = makeToken(60, 10).split(".");
    const editedPayload = Buffer.from(JSON.stringify({ id: "OTHER", roles: ["SUPER_ADMIN"], createdAt: new Date().toISOString(), exp: 9_999_999_999 })).toString("base64url");
    expect(() => JwtService.RegenerateToken(`${header}.${editedPayload}.${signature}`)).toThrow("not valid");
  });
});
