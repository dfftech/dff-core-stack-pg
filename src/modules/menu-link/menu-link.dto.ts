import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class MenuLinkDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    active: t.Optional(t.Boolean()),
    href: t.String(),
    icon: t.String(),
    menuGroupId: t.Optional(t.String()),
    name: t.Optional(t.String()),
    nameLang: t.Record(t.String(), t.String()),
    priority: t.Number(),
    persona: t.Optional(t.String()),
  });

  static readonly SearchSchema = t.Object({
    searchTerm: t.Optional(t.String()),
    menuGroupId: t.Optional(t.String()),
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

export type MenuLinkSaveDto = Static<typeof MenuLinkDto.SaveSchema>;

export type SearchMenuLinksDto = Static<typeof MenuLinkDto.SearchSchema>;

export type MenuLinkIdParams = Static<typeof MenuLinkDto.IdParamsSchema>;

export type MenuLinkIdQuery = Static<typeof MenuLinkDto.IdQuerySchema>;

export type MenuLinkUpsertData = {
  id: string;
  active: boolean;
  href: string;
  icon: string;
  menuGroupId: string;
  name: string;
  nameLang: Record<string, string>;
  priority: number;
  persona?: string;
};
