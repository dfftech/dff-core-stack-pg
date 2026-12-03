import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { buildAppSettingService } from "../app-setting/app-setting.factory.ts";
import { SssController } from "./sss.controller.ts";
import { SssService } from "./sss.service.ts";

export class SssModule implements IModule {
  private readonly database: Database;

  private readonly controller: SssController;

  constructor(database: Database) {
    this.database = database;
    const appSettingService = buildAppSettingService(database);
    const service = new SssService(appSettingService);
    this.controller = new SssController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "sss-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
