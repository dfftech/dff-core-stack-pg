import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class EnquiryDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    name: t.String(),
    email: t.String(),
    phone: t.Optional(t.String()),
    summary: t.Optional(t.String()),
    type: t.Optional(t.String()),
    fileUrl: t.Optional(t.String()),
    data: t.Optional(t.Record(t.String(), t.Any())),
    active: t.Optional(t.Boolean()),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
  });

  static readonly GetQuerySchema = t.Object({ type: t.Optional(t.String()) });

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type EnquirySaveDto = Static<typeof EnquiryDto.SaveSchema>;

export type EnquirySearchDto = Static<typeof EnquiryDto.SearchSchema>;

export type EnquiryGetQuery = Static<typeof EnquiryDto.GetQuerySchema>;

export type EnquiryIdParams = Static<typeof EnquiryDto.IdParamsSchema>;
