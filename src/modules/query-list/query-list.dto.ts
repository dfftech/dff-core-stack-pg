import type { SearchType } from "dff-util";
import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";
import type { RequestQueryType } from "../../shared/app-types.ts";

export class QueryListDto {
  static readonly QuerySchema = t.Object(
    {
      ...searchFields,
      order: t.Optional(t.String()),
      query: t.Optional(t.String()),
    },
    { additionalProperties: true },
  );

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type QueryListQuery = Static<typeof QueryListDto.QuerySchema>;

export type QueryListIdParams = Static<typeof QueryListDto.IdParamsSchema>;

export type QueryListRequest = { id: string } & RequestQueryType & SearchType;
