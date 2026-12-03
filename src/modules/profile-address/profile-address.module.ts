import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { ProfileAddressController } from "./profile-address.controller.ts";
import { ProfileAddressRepository } from "./profile-address.repository.ts";
import { ProfileAddressService } from "./profile-address.service.ts";

export class ProfileAddressModule implements IModule {
  private readonly database: Database;

  private readonly controller: ProfileAddressController;

  constructor(database: Database) {
    this.database = database;
    const repository = new ProfileAddressRepository(database);
    const service = new ProfileAddressService(repository);
    this.controller = new ProfileAddressController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "profile-address-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
