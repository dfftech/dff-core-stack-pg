import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class TemplateDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    name: t.String(),
    lang: t.Optional(t.String()),
    channel: t.Optional(t.String()),
    subject: t.Optional(t.String()),
    content: t.String(),
    active: t.Optional(t.Boolean()),
  });

  static readonly RenderSchema = t.Object({
    templateId: t.String(),
    lang: t.Optional(t.String()),
    data: t.Optional(t.Record(t.String(), t.Any())),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
    lang: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type TemplateSaveDto = Static<typeof TemplateDto.SaveSchema>;

export type TemplateRenderDto = Static<typeof TemplateDto.RenderSchema>;

export type TemplateSearchRequest = Static<typeof TemplateDto.SearchSchema>;

export type TemplateIdParams = Static<typeof TemplateDto.IdParamsSchema>;
