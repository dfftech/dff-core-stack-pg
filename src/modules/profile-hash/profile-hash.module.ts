import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { ProfileHashController } from "./profile-hash.controller.ts";
import { buildProfileHashService } from "./profile-hash.factory.ts";

export class ProfileHashModule implements IModule {
  private readonly database: Database;

  private readonly controller: ProfileHashController;

  constructor(database: Database) {
    this.database = database;
    const service = buildProfileHashService(database);
    this.controller = new ProfileHashController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "profile-hash-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
