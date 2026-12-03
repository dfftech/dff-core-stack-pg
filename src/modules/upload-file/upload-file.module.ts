import { Elysia, type AnyElysia } from "elysia";
import type { Database, IModule } from "shared-lib-pg";
import { UploadFileController } from "./upload-file.controller.ts";
import { UploadFileRepository } from "./upload-file.repository.ts";
import { UploadFileService } from "./upload-file.service.ts";

export class UploadFileModule implements IModule {
  private readonly database: Database;

  private readonly controller: UploadFileController;

  constructor(database: Database) {
    this.database = database;
    const repository = new UploadFileRepository(database);
    const service = new UploadFileService(repository);
    this.controller = new UploadFileController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "upload-file-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
