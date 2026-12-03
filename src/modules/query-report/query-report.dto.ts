import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class QueryReportDto {
  static readonly QuerySchema = t.Object({ query: t.Optional(t.String()) }, { additionalProperties: true });

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type QueryReportQuery = Static<typeof QueryReportDto.QuerySchema>;

export type QueryReportIdParams = Static<typeof QueryReportDto.IdParamsSchema>;
