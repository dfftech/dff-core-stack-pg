import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { appConfig } from "../../config.ts";
import { HealthController } from "./health.controller.ts";
import { HealthService } from "./health.service.ts";

export class HealthModule implements IModule {
  private readonly database: Database;

  private readonly controller: HealthController;

  constructor(database: Database) {
    this.database = database;
    const service = new HealthService(appConfig.version);
    this.controller = new HealthController(service);
  }

  register(app: AnyElysia): void {
    const tenantOptions = { tenantParam: "id" };
    const tenantDb = this.database.tenantPlugin(tenantOptions);
    const routes = new Elysia({ name: "health-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
