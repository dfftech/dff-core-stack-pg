import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class MenuRoleDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    name: t.Optional(t.String()),
    nameLang: t.Record(t.String(), t.String()),
    persona: t.String(),
    active: t.Optional(t.Boolean()),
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

export type MenuRoleSaveDto = Static<typeof MenuRoleDto.SaveSchema>;

export type SearchMenuRolesDto = Static<typeof MenuRoleDto.SearchSchema>;

export type MenuRoleIdParams = Static<typeof MenuRoleDto.IdParamsSchema>;

export type MenuRoleIdQuery = Static<typeof MenuRoleDto.IdQuerySchema>;

export type MenuRoleUpsertData = {
  id: string;
  name: string;
  nameLang: Record<string, string>;
  persona: string;
  active: boolean;
};
