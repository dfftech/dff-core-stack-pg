import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { TemplateController } from "./template.controller.ts";
import { buildTemplateService } from "./template.factory.ts";

export class TemplateModule implements IModule {
  private readonly database: Database;

  private readonly controller: TemplateController;

  constructor(database: Database) {
    this.database = database;
    const service = buildTemplateService(database);
    this.controller = new TemplateController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "template-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
