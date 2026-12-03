import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class MenuAccessDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    menuRoleId: t.String(),
    menuLinkId: t.String(),
    read: t.Boolean(),
    create: t.Boolean(),
    update: t.Boolean(),
    delete: t.Boolean(),
    persona: t.Optional(t.String()),
  });

  static readonly SearchSchema = t.Object({
    menuRoleId: t.Optional(t.Union([t.String(), t.Array(t.String())])),
    menuLinkId: t.Optional(t.String()),
    persona: t.Optional(t.String()),
    page: t.Optional(t.Number()),
    limit: t.Optional(t.Number()),
    orderBy: t.Optional(t.String()),
    order: t.Optional(t.String()),
  });

  static readonly BulkMenuLinkSchema = t.Object({
    menuLinkId: t.String(),
    read: t.Boolean(),
    create: t.Boolean(),
    update: t.Boolean(),
    delete: t.Boolean(),
  });

  static readonly BulkCreateSchema = t.Object({
    menuRoleId: t.String(),
    menuLinks: t.Array(MenuAccessDto.BulkMenuLinkSchema),
  });

  static readonly CheckAccessSchema = t.Object({
    menuRoleIds: t.Array(t.String()),
    menuLinkId: t.String(),
    action: t.Union([t.Literal("read"), t.Literal("create"), t.Literal("update"), t.Literal("delete")]),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });

  static readonly IdQuerySchema = t.Object({ id: t.String() });
}

export type MenuAccessSaveDto = Static<typeof MenuAccessDto.SaveSchema>;

export type SearchMenuAccessDto = Static<typeof MenuAccessDto.SearchSchema>;

export type BulkMenuLinkAccess = Static<typeof MenuAccessDto.BulkMenuLinkSchema>;

export type BulkCreateMenuAccessDto = Static<typeof MenuAccessDto.BulkCreateSchema>;

export type CheckAccessDto = Static<typeof MenuAccessDto.CheckAccessSchema>;

export type MenuAccessAction = CheckAccessDto["action"];

export type MenuAccessIdParams = Static<typeof MenuAccessDto.IdParamsSchema>;

export type MenuAccessIdQuery = Static<typeof MenuAccessDto.IdQuerySchema>;

export type MenuAccessUpsertData = {
  id: string;
  menuRoleId: string;
  menuLinkId: string;
  read: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
  persona?: string;
};
