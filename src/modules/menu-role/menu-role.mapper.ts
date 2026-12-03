import { toViewMapper } from "shared-lib-pg";
import type { MenuRoleEntity } from "./menu-role.entity.ts";
import type { MenuRolesData } from "./menu-role.types.ts";

export class MenuRoleMapper {

  static ToView(entity: MenuRoleEntity): MenuRolesData {
    return toViewMapper(entity) as MenuRolesData;
  }

  static ToViewList(entities: MenuRoleEntity[]): MenuRolesData[] {
    const views: MenuRolesData[] = [];
    for (const entity of entities) {
      const view = MenuRoleMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
