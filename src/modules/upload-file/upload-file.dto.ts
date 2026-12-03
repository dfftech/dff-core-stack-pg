import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class UploadFileDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    name: t.String(),
    url: t.String(),
    status: t.Optional(t.String()),
    type: t.String(),
    provider: t.String(),
    summary: t.Optional(t.Union([t.String(), t.Null()])),
    errorSummary: t.Optional(t.Union([t.String(), t.Null()])),
    active: t.Optional(t.Boolean()),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
    provider: t.Optional(t.String()),
    type: t.Optional(t.String()),
    status: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });

  static readonly DeleteSchema = t.Object({ id: t.String() });

  static readonly StatusSchema = t.Object({
    id: t.String(),
    status: t.String(),
    summary: t.Optional(t.Union([t.String(), t.Null()])),
    errorSummary: t.Optional(t.Union([t.String(), t.Null()])),
  });
}

export type UploadFileSaveDto = Static<typeof UploadFileDto.SaveSchema>;

export type UploadFileSearchRequest = Static<typeof UploadFileDto.SearchSchema>;

export type UploadFileIdParams = Static<typeof UploadFileDto.IdParamsSchema>;

export type UploadFileDeleteDto = Static<typeof UploadFileDto.DeleteSchema>;

export type UploadFileStatusDto = Static<typeof UploadFileDto.StatusSchema>;
