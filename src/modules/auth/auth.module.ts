import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { buildAppSettingService } from "../app-setting/app-setting.factory.ts";
import { buildMailService } from "../mail/mail.factory.ts";
import { buildOtpVerificationService } from "../otp-verification/otp-verification.factory.ts";
import { buildProfileHashService } from "../profile-hash/profile-hash.factory.ts";
import { buildProfileService } from "../profile/profile.factory.ts";
import { AuthController } from "./auth.controller.ts";
import { AuthService } from "./auth.service.ts";

export class AuthModule implements IModule {
  private readonly database: Database;

  private readonly controller: AuthController;

  constructor(database: Database) {
    this.database = database;
    const profileService = buildProfileService(database);
    const profileHashService = buildProfileHashService(database);
    const otpVerificationService = buildOtpVerificationService(database);
    const mailService = buildMailService(database);
    const appSettingService = buildAppSettingService(database);
    const services = { profileService, profileHashService, otpVerificationService, mailService, appSettingService };
    const service = new AuthService(services);
    this.controller = new AuthController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "auth-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
