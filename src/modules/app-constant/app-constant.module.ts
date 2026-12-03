import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { AppConstantController } from "./app-constant.controller.ts";
import { AppConstantRepository } from "./app-constant.repository.ts";
import { AppConstantService } from "./app-constant.service.ts";

export class AppConstantModule implements IModule {
  private readonly database: Database;

  private readonly controller: AppConstantController;

  constructor(database: Database) {
    this.database = database;
    const repository = new AppConstantRepository(database);
    const service = new AppConstantService(repository);
    this.controller = new AppConstantController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "app-constant-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
