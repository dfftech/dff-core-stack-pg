import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { SiteContentController } from "./site-content.controller.ts";
import { SiteContentRepository } from "./site-content.repository.ts";
import { SiteContentService } from "./site-content.service.ts";

export class SiteContentModule implements IModule {
  private readonly database: Database;

  private readonly controller: SiteContentController;

  constructor(database: Database) {
    this.database = database;
    const repository = new SiteContentRepository(database);
    const service = new SiteContentService(repository);
    this.controller = new SiteContentController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "site-content-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
