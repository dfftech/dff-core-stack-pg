import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { AppSettingController } from "./app-setting.controller.ts";
import { buildAppSettingService } from "./app-setting.factory.ts";

export class AppSettingModule implements IModule {
  private readonly database: Database;

  private readonly controller: AppSettingController;

  constructor(database: Database) {
    this.database = database;
    const service = buildAppSettingService(database);
    this.controller = new AppSettingController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "app-setting-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
