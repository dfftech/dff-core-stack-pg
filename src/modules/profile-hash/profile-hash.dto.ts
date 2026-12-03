import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class ProfileHashDto {
  static readonly SaveSchema = t.Object({
    id: t.String(),
    provider: t.Optional(t.String()),

    password: t.Optional(t.String()),
    hashData: t.Optional(t.String()),
    hashSalt: t.Optional(t.String()),
    updatedAt: t.Optional(t.Union([t.String(), t.Date()])),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type ProfileHashSaveDto = Static<typeof ProfileHashDto.SaveSchema>;

export type ProfileHashSearchDto = Static<typeof ProfileHashDto.SearchSchema>;

export type ProfileHashIdParams = Static<typeof ProfileHashDto.IdParamsSchema>;
