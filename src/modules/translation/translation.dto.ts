import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class TranslationDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    type: t.String(),
    key: t.String(),
    data: t.Optional(t.Record(t.String(), t.Any())),
    active: t.Optional(t.Boolean()),
  });

  static readonly TextSchema = t.Object({
    text: t.String(),
    source: t.Optional(t.String()),
    target: t.String(),
  });

  static readonly FillSchema = t.Object({
    lang: t.String(),
    source: t.Optional(t.String()),
  });

  static readonly SearchSchema = t.Object({
    limit: t.Optional(t.Number()),
    skip: t.Optional(t.Number()),
    searchTerm: t.Optional(t.String()),
    active: t.Optional(t.Boolean()),
    type: t.Optional(t.String()),
    lang: t.Optional(t.String()),
    filters: t.Optional(t.String()),
  });

  static readonly DataSchema = t.Object({
    type: t.Optional(t.String()),
    lang: t.Optional(t.String()),
  });

  static readonly LangSchema = t.Object({
    lang: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });

  static readonly LangParamsSchema = t.Object({ lang: t.String() });
}

export type TranslationSaveDto = Static<typeof TranslationDto.SaveSchema>;

export type TranslationTextDto = Static<typeof TranslationDto.TextSchema>;

export type TranslationFillDto = Static<typeof TranslationDto.FillSchema>;

export type TranslationSearchDto = Static<typeof TranslationDto.SearchSchema>;

export type TranslationDataDto = Static<typeof TranslationDto.DataSchema>;

export type TranslationLangDto = Static<typeof TranslationDto.LangSchema>;

export type TranslationIdParams = Static<typeof TranslationDto.IdParamsSchema>;

export type TranslationLangParams = Static<typeof TranslationDto.LangParamsSchema>;

export type TranslationKeyMap = Record<string, Record<string, string>>;
