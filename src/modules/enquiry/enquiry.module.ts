import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { EnquiryController } from "./enquiry.controller.ts";
import { EnquiryRepository } from "./enquiry.repository.ts";
import { EnquiryService } from "./enquiry.service.ts";

export class EnquiryModule implements IModule {
  private readonly database: Database;

  private readonly controller: EnquiryController;

  constructor(database: Database) {
    this.database = database;
    const repository = new EnquiryRepository(database);
    const service = new EnquiryService(repository);
    this.controller = new EnquiryController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "enquiry-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
