import { toViewMapper } from "shared-lib-pg";
import type { MenuAccessEntity } from "./menu-access.entity.ts";
import type { MenuAccessData } from "./menu-access.types.ts";

export class MenuAccessMapper {

  static ToView(entity: MenuAccessEntity): MenuAccessData {
    return toViewMapper(entity) as MenuAccessData;
  }

  static ToViewList(entities: MenuAccessEntity[]): MenuAccessData[] {
    const views: MenuAccessData[] = [];
    for (const entity of entities) {
      const view = MenuAccessMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
