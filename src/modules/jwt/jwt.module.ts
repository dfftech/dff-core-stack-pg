import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { JwtController } from "./jwt.controller.ts";

export class JwtModule implements IModule {
  private readonly controller: JwtController;

  constructor(_database: Database) {
    this.controller = new JwtController();
  }

  register(app: AnyElysia): void {
    const routes = new Elysia({ name: "jwt-routes" });
    this.controller.register(routes);
    app.use(routes);
  }
}
