import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class AppSettingDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    type: t.String(),
    code: t.String(),
    name: t.Optional(t.String()),
    active: t.Optional(t.Boolean()),
    isPublic: t.Optional(t.Boolean()),
    data: t.Optional(t.Record(t.String(), t.Any())),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });

  static readonly TypeParamsSchema = t.Object({ type: t.String() });
}

export type AppSettingSaveDto = Static<typeof AppSettingDto.SaveSchema>;

export type AppSettingSearchDto = Static<typeof AppSettingDto.SearchSchema>;

export type AppSettingIdParams = Static<typeof AppSettingDto.IdParamsSchema>;

export type AppSettingTypeParams = Static<typeof AppSettingDto.TypeParamsSchema>;
