import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { MappingController } from "./mapping.controller.ts";
import { buildMappingService } from "./mapping.factory.ts";

export class MappingModule implements IModule {
  private readonly database: Database;

  private readonly controller: MappingController;

  constructor(database: Database) {
    this.database = database;
    const service = buildMappingService(database);
    this.controller = new MappingController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "mapping-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
