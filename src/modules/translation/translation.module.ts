import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { TranslationController } from "./translation.controller.ts";
import { TranslationRepository } from "./translation.repository.ts";
import { TranslationService } from "./translation.service.ts";

export class TranslationModule implements IModule {
  private readonly database: Database;

  private readonly controller: TranslationController;

  constructor(database: Database) {
    this.database = database;
    const repository = new TranslationRepository(database);
    const service = new TranslationService(repository);
    this.controller = new TranslationController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "translation-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
