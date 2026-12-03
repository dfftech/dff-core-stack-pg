import { toViewMapper } from "shared-lib-pg";
import type { MenuGroupEntity } from "./menu-group.entity.ts";
import type { MenuGroupsData } from "./menu-group.types.ts";

export class MenuGroupMapper {

  static ToView(entity: MenuGroupEntity): MenuGroupsData {
    return toViewMapper(entity) as MenuGroupsData;
  }

  static ToViewList(entities: MenuGroupEntity[]): MenuGroupsData[] {
    const views: MenuGroupsData[] = [];
    for (const entity of entities) {
      const view = MenuGroupMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
