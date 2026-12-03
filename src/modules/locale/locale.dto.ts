import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class LocaleDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    lang: t.Optional(t.String()),
    country: t.Optional(t.String()),
    name: t.Optional(t.String()),
    dir: t.Optional(t.String()),
    locale: t.Optional(t.String()),
    active: t.Optional(t.Boolean()),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type LocaleSaveDto = Static<typeof LocaleDto.SaveSchema>;

export type LocaleSearchDto = Static<typeof LocaleDto.SearchSchema>;

export type LocaleIdParams = Static<typeof LocaleDto.IdParamsSchema>;
