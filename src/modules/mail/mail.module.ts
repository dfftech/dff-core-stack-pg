import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { MailController } from "./mail.controller.ts";
import { buildMailService } from "./mail.factory.ts";

export class MailModule implements IModule {
  private readonly database: Database;

  private readonly controller: MailController;

  constructor(database: Database) {
    this.database = database;
    const service = buildMailService(database);
    this.controller = new MailController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "mail-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
