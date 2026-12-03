import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { AddressController } from "./address.controller.ts";
import { AddressRepository } from "./address.repository.ts";
import { AddressService } from "./address.service.ts";

export class AddressModule implements IModule {
  private readonly database: Database;

  private readonly controller: AddressController;

  constructor(database: Database) {
    this.database = database;
    const repository = new AddressRepository(database);
    const service = new AddressService(repository);
    this.controller = new AddressController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "address-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
