import type { Database } from "shared-lib-pg";
import { MenuAccessRepository } from "../menu-access/menu-access.repository.ts";
import { MenuAccessService } from "../menu-access/menu-access.service.ts";
import { MenuGroupRepository } from "../menu-group/menu-group.repository.ts";
import { MenuGroupService } from "../menu-group/menu-group.service.ts";
import { MenuRoleRepository } from "../menu-role/menu-role.repository.ts";
import { MenuRoleService } from "../menu-role/menu-role.service.ts";
import { MenuLinkRepository } from "./menu-link.repository.ts";
import { MenuLinkService } from "./menu-link.service.ts";

export type MenuServices = {
  menuGroupService: MenuGroupService;
  menuLinkService: MenuLinkService;
  menuAccessService: MenuAccessService;
  menuRoleService: MenuRoleService;
};

export function buildMenuServices(database: Database): MenuServices {
  const menuLinkRepository = new MenuLinkRepository(database);
  const menuGroupRepository = new MenuGroupRepository(database);
  const menuRoleRepository = new MenuRoleRepository(database);
  const menuAccessRepository = new MenuAccessRepository(database);

  const menuLinkService = new MenuLinkService(menuLinkRepository);
  const menuGroupService = new MenuGroupService(menuGroupRepository, menuLinkService);
  menuLinkService.BindMenuGroupService(menuGroupService);

  const menuRoleService = new MenuRoleService(menuRoleRepository, menuLinkService);
  const menuAccessService = new MenuAccessService(
    menuAccessRepository,
    menuGroupService,
    menuLinkService,
    menuRoleService,
  );
  menuRoleService.BindMenuAccessService(menuAccessService);

  return { menuGroupService, menuLinkService, menuAccessService, menuRoleService };
}
