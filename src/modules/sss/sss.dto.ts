import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class SssDto {
  static readonly UrlQuerySchema = t.Object({
    fileName: t.String(),
    type: t.String(),
    private: t.Optional(t.Boolean()),
  });
}

export type SssUrlRequest = Static<typeof SssDto.UrlQuerySchema>;
