import { t } from "elysia";
import { type SessionInfo, type Static } from "shared-lib-pg";

export class JwtDto {

  static readonly GenerateSchema = t.Object({
    id: t.String(),
    roles: t.Array(t.String()),
    email: t.Optional(t.String()),
    mobile: t.Optional(t.String()),
    name: t.Optional(t.String()),
    tenant: t.Optional(t.String()),
    requestId: t.Optional(t.String()),
    type: t.Optional(t.String()),
    token: t.Optional(t.String()),
    iat: t.Optional(t.Number()),
    exp: t.Optional(t.Number()),

    expiresIn: t.Optional(t.Number()),
  });

  static readonly VerifySchema = t.Object({ token: t.String() });
}

export type GenerateTokenRequest = Static<typeof JwtDto.GenerateSchema>;

export type VerifyTokenRequest = Static<typeof JwtDto.VerifySchema>;

export type GenerateTokenResponse = {
  token: string;

  currentTime: string;

  createdAt: string;

  expiresAt: string;

  regenerationExpiresAt: string;
};

export type VerifyTokenResponse = {
  valid: boolean;
  session: SessionInfo | null;

  currentTime: string;

  createdAt?: string;

  expiresAt?: string;

  regenerationExpiresAt?: string;
};

export type RegenerateTokenResponse = {
  token: string;

  currentTime: string;

  createdAt: string;

  expiresAt: string;

  regenerationExpiresAt: string;
};
