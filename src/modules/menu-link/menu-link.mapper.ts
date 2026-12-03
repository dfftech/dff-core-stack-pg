import { toViewMapper } from "shared-lib-pg";
import type { MenuLinkEntity } from "./menu-link.entity.ts";
import type { MenuLinksData } from "./menu-link.types.ts";

export class MenuLinkMapper {

  static ToView(entity: MenuLinkEntity): MenuLinksData {
    return toViewMapper(entity) as MenuLinksData;
  }

  static ToViewList(entities: MenuLinkEntity[]): MenuLinksData[] {
    const views: MenuLinksData[] = [];
    for (const entity of entities) {
      const view = MenuLinkMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
