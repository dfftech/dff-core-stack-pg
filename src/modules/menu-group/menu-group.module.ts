import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { buildMenuServices } from "../menu-link/menu.factory.ts";
import { MenuGroupController } from "./menu-group.controller.ts";

export class MenuGroupModule implements IModule {
  private readonly database: Database;

  private readonly controller: MenuGroupController;

  constructor(database: Database) {
    this.database = database;
    const services = buildMenuServices(database);
    this.controller = new MenuGroupController(services.menuGroupService);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "menu-group-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
