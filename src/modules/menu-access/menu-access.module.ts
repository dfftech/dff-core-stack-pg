import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { buildMenuServices } from "../menu-link/menu.factory.ts";
import { MenuAccessController } from "./menu-access.controller.ts";

export class MenuAccessModule implements IModule {
  private readonly database: Database;

  private readonly controller: MenuAccessController;

  constructor(database: Database) {
    this.database = database;
    const services = buildMenuServices(database);
    this.controller = new MenuAccessController(services.menuAccessService);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "menu-access-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
