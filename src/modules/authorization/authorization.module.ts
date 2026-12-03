import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { AuthorizationController } from "./authorization.controller.ts";
import { AuthorizationRepository } from "./authorization.repository.ts";
import { AuthorizationService } from "./authorization.service.ts";

export class AuthorizationModule implements IModule {
  private readonly database: Database;

  private readonly controller: AuthorizationController;

  constructor(database: Database) {
    this.database = database;
    const repository = new AuthorizationRepository(database);
    const service = new AuthorizationService(repository);
    this.controller = new AuthorizationController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "authorization-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
