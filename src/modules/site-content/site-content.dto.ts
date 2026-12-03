import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class SiteContentDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    type: t.String(),
    version: t.String(),
    lang: t.Optional(t.String()),
    content: t.String(),
    priority: t.Optional(t.Number()),
    active: t.Optional(t.Boolean()),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
    lang: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });

  static readonly TypeParamsSchema = t.Object({ type: t.String() });

  static readonly GetQuerySchema = t.Object({
    lang: t.Optional(t.String()),
  });
}

export type SiteContentSaveDto = Static<typeof SiteContentDto.SaveSchema>;

export type SiteContentSearchDto = Static<typeof SiteContentDto.SearchSchema>;

export type SiteContentIdParams = Static<typeof SiteContentDto.IdParamsSchema>;

export type SiteContentTypeParams = Static<typeof SiteContentDto.TypeParamsSchema>;

export type SiteContentGetQuery = Static<typeof SiteContentDto.GetQuerySchema>;

export type SiteContentGetRequest = {
  type: string;
  lang?: string;
};
