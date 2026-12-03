import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { buildMenuServices } from "./menu.factory.ts";
import { MenuLinkController } from "./menu-link.controller.ts";

export class MenuLinkModule implements IModule {
  private readonly database: Database;

  private readonly controller: MenuLinkController;

  constructor(database: Database) {
    this.database = database;
    const services = buildMenuServices(database);
    this.controller = new MenuLinkController(services.menuLinkService);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "menu-link-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
