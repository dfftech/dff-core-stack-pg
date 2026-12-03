import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class QueryLoadDto {
  static readonly QuerySchema = t.Object({ query: t.Optional(t.String()) }, { additionalProperties: true });

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type QueryLoadQuery = Static<typeof QueryLoadDto.QuerySchema>;

export type QueryLoadIdParams = Static<typeof QueryLoadDto.IdParamsSchema>;
