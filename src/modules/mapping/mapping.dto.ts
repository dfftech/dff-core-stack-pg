import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class MappingDto {

  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    type: t.String(),
    entityField: t.String(),
    inputField: t.Optional(t.String()),
    isRequired: t.Optional(t.Boolean()),
    compute: t.Optional(t.Array(t.String())),
    aiSummary: t.Optional(t.String()),
    active: t.Optional(t.Boolean()),
  });

  static readonly BatchSaveSchema = t.Object({
    items: t.Array(MappingDto.SaveSchema),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
    type: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });

  static readonly TypeParamsSchema = t.Object({ type: t.String() });
}

export type MappingSaveDto = Static<typeof MappingDto.SaveSchema>;

export type MappingBatchSaveRequest = Static<typeof MappingDto.BatchSaveSchema>;

export type MappingSearchRequest = Static<typeof MappingDto.SearchSchema>;

export type MappingIdParams = Static<typeof MappingDto.IdParamsSchema>;

export type MappingTypeParams = Static<typeof MappingDto.TypeParamsSchema>;
