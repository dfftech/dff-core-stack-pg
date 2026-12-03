import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { LocaleController } from "./locale.controller.ts";
import { LocaleRepository } from "./locale.repository.ts";
import { LocaleService } from "./locale.service.ts";

export class LocaleModule implements IModule {
  private readonly database: Database;

  private readonly controller: LocaleController;

  constructor(database: Database) {
    this.database = database;
    const repository = new LocaleRepository(database);
    const service = new LocaleService(repository);
    this.controller = new LocaleController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "locale-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
