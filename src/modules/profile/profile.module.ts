import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { ProfileController } from "./profile.controller.ts";
import { buildProfileService } from "./profile.factory.ts";

export class ProfileModule implements IModule {
  private readonly database: Database;

  private readonly controller: ProfileController;

  constructor(database: Database) {
    this.database = database;
    const service = buildProfileService(database);
    this.controller = new ProfileController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "profile-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
