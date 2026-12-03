import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class ProfileDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    name: t.String(),
    nameLang: t.Optional(t.Record(t.String(), t.String())),
    pic: t.Optional(t.String()),
    email: t.Optional(t.String()),
    mobile: t.Optional(t.String()),
    telCode: t.Optional(t.String()),
    persona: t.String(),
    isEmailVerified: t.Optional(t.Boolean()),
    isMobileVerified: t.Optional(t.Boolean()),
    roles: t.Optional(t.Array(t.String())),
    active: t.Optional(t.Boolean()),

    password: t.Optional(t.String()),

    provider: t.Optional(t.String()),
    updatedAt: t.Optional(t.Union([t.String(), t.Date()])),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
  });

  static readonly RoleSearchSchema = t.Object({ roleId: t.String() });

  static readonly RoleSchema = t.Object({ profileId: t.String(), roleId: t.String() });

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type ProfileSaveDto = Static<typeof ProfileDto.SaveSchema>;

export type ProfileSearchDto = Static<typeof ProfileDto.SearchSchema>;

export type ProfileRoleSearchDto = Static<typeof ProfileDto.RoleSearchSchema>;

export type ProfileRoleDto = Static<typeof ProfileDto.RoleSchema>;

export type ProfileIdParams = Static<typeof ProfileDto.IdParamsSchema>;
