import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class HealthDto {
  static readonly IdParamsSchema = t.Object({ id: t.String() });

  static readonly QuerySchema = t.Object({
    query: t.Optional(t.String()),
  });
}

export type HealthIdParams = Static<typeof HealthDto.IdParamsSchema>;

export type HealthQuery = Static<typeof HealthDto.QuerySchema>;

export type HealthView = {
  message: string;
  tenant: string;
  version: string;
  query: { query: string } | undefined;
};
