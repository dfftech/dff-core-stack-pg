import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { QueryLoadController } from "./query-load.controller.ts";
import { QueryLoadRepository } from "./query-load.repository.ts";
import { QueryLoadService } from "./query-load.service.ts";

export class QueryLoadModule implements IModule {
  private readonly database: Database;

  private readonly controller: QueryLoadController;

  constructor(database: Database) {
    this.database = database;
    const repository = new QueryLoadRepository();
    const service = new QueryLoadService(repository);
    this.controller = new QueryLoadController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "query-load-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
