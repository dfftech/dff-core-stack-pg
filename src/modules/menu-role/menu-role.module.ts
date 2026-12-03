import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { buildMenuServices } from "../menu-link/menu.factory.ts";
import { MenuRoleController } from "./menu-role.controller.ts";

export class MenuRoleModule implements IModule {
  private readonly database: Database;

  private readonly controller: MenuRoleController;

  constructor(database: Database) {
    this.database = database;
    const services = buildMenuServices(database);
    this.controller = new MenuRoleController(services.menuRoleService);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "menu-role-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
