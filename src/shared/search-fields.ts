import { t } from "elysia";

export const searchFields = {
  limit: t.Optional(t.Number({ minimum: 0 })),
  skip: t.Optional(t.Number({ minimum: 0 })),
  orderBy: t.Optional(t.String()),
  order: t.Optional(t.String()),
  searchTerm: t.Optional(t.String()),
  active: t.Optional(t.Boolean()),
  filters: t.Optional(t.String()),
};
