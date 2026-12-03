import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { buildMappingService } from "../mapping/mapping.factory.ts";
import { MappingEntityController } from "./mapping-entity.controller.ts";
import { MappingEntityService } from "./mapping-entity.service.ts";

export class MappingEntityModule implements IModule {
  private readonly database: Database;

  private readonly controller: MappingEntityController;

  constructor(database: Database) {
    this.database = database;
    const mappingService = buildMappingService(database);
    const service = new MappingEntityService(mappingService);
    this.controller = new MappingEntityController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "mapping-entity-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
