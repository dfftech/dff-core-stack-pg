import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { buildAppSettingService } from "../app-setting/app-setting.factory.ts";
import { buildLocaleService } from "../locale/locale.factory.ts";
import { UtilController } from "./util.controller.ts";
import { UtilService } from "./util.service.ts";

export class UtilModule implements IModule {
  private readonly database: Database;

  private readonly controller: UtilController;

  constructor(database: Database) {
    this.database = database;
    const appSettingService = buildAppSettingService(database);
    const localeService = buildLocaleService(database);
    const service = new UtilService(appSettingService, localeService);
    this.controller = new UtilController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "util-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
