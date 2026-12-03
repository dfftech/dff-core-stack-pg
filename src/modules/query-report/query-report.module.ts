import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { QueryReportController } from "./query-report.controller.ts";
import { QueryReportRepository } from "./query-report.repository.ts";
import { QueryReportService } from "./query-report.service.ts";

export class QueryReportModule implements IModule {
  private readonly database: Database;

  private readonly controller: QueryReportController;

  constructor(database: Database) {
    this.database = database;
    const repository = new QueryReportRepository();
    const service = new QueryReportService(repository);
    this.controller = new QueryReportController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "query-report-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
