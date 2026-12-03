import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class AuthorizationDto {

  static readonly IdParamsSchema = t.Object({ id: t.String() });

  static readonly QuerySchema = t.Object({
    roles: t.Optional(t.String()),
    query: t.Optional(t.String()),
  });
}

export type AuthorizationIdParams = Static<typeof AuthorizationDto.IdParamsSchema>;

export type AuthorizationQuery = Static<typeof AuthorizationDto.QuerySchema>;

export type AuthorizationRequestDto = {
  persona: string;
  roles: string[];
};

export type PermissionData = {
  read: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
};

export type AuthorizationMenuData = PermissionData & {
  id: string;
  type: "group" | "link";
  name: string;
  nameLang: Record<string, string>;
  icon: string;
  href?: string;
  priority: number;
  persona: string | null;
  menuGroupId?: string | null;
  children: AuthorizationMenuData[];
};
