import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { QueryListController } from "./query-list.controller.ts";
import { QueryListRepository } from "./query-list.repository.ts";
import { QueryListService } from "./query-list.service.ts";

export class QueryListModule implements IModule {
  private readonly database: Database;

  private readonly controller: QueryListController;

  constructor(database: Database) {
    this.database = database;
    const repository = new QueryListRepository();
    const service = new QueryListService(repository);
    this.controller = new QueryListController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "query-list-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
