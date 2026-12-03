import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class MenuGroupDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    active: t.Optional(t.Boolean()),
    icon: t.String(),
    name: t.Optional(t.String()),
    nameLang: t.Record(t.String(), t.String()),
    priority: t.Number(),
    persona: t.String(),
  });

  static readonly SearchSchema = t.Object({
    searchTerm: t.Optional(t.String()),
    persona: t.Optional(t.String()),
    active: t.Optional(t.Boolean()),
    page: t.Optional(t.Number()),
    limit: t.Optional(t.Number()),
    orderBy: t.Optional(t.String()),
    order: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });

  static readonly IdQuerySchema = t.Object({ id: t.String() });
}

export type MenuGroupSaveDto = Static<typeof MenuGroupDto.SaveSchema>;

export type SearchMenuGroupsDto = Static<typeof MenuGroupDto.SearchSchema>;

export type MenuGroupIdParams = Static<typeof MenuGroupDto.IdParamsSchema>;

export type MenuGroupIdQuery = Static<typeof MenuGroupDto.IdQuerySchema>;

export type MenuGroupUpsertData = {
  id: string;
  active: boolean;
  icon: string;
  name: string;
  nameLang: Record<string, string>;
  priority: number;
  persona: string;
};
