// token-cookie.ts
// The HttpOnly access-token cookie, set again after /jwt-regenerate so the cookie and the Bearer token stay equal.
// The attributes must match the cookie the sign-in gateway (botnbolt-sor-ms) sets: same name, path and Partitioned,
// or the browser keeps two cookies instead of replacing one.
import type { Cookie } from "elysia";
import { serviceConfig } from "../config.ts";

/** Cookie jar of an Elysia request context. */
export type CookieJar = Record<string, Cookie<unknown>>;

/** Cross-site (the web app and the API are on different sites), so SameSite=None + Secure + Partitioned. */
const TOKEN_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "none",
  partitioned: true,
  path: "/",
} as const;

/** Sets the token cookie; it lives as long as the token can still be regenerated (exp + grace period). */
export function setTokenCookie(cookie: CookieJar, token: string, maxAgeSeconds: number): void {
  const name = serviceConfig.tokenCookieName;
  const maxAge = Math.max(0, Math.floor(maxAgeSeconds));
  cookie[name].set({ ...TOKEN_COOKIE_OPTIONS, value: token, maxAge });
}
