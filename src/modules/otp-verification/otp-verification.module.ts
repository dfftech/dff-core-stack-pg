import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { OtpVerificationController } from "./otp-verification.controller.ts";
import { buildOtpVerificationService } from "./otp-verification.factory.ts";

export class OtpVerificationModule implements IModule {
  private readonly database: Database;

  private readonly controller: OtpVerificationController;

  constructor(database: Database) {
    this.database = database;
    const service = buildOtpVerificationService(database);
    this.controller = new OtpVerificationController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "otp-verification-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
