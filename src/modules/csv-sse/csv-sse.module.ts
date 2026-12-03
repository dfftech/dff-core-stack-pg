import { Elysia, type AnyElysia } from "elysia";
import { KafkaClient, type Database, type IModule } from "shared-lib-pg";
import { appConfig } from "../../config.ts";
import { CsvSseController } from "./csv-sse.controller.ts";
import { CsvSseService } from "./csv-sse.service.ts";

export class CsvSseModule implements IModule {
  private readonly database: Database;

  private readonly controller: CsvSseController;

  constructor(database: Database) {
    this.database = database;
    const kafka = new KafkaClient(appConfig.kafka);
    const service = new CsvSseService(kafka);
    this.controller = new CsvSseController(service);
  }

  register(app: AnyElysia): void {
    const tenantDb = this.database.tenantPlugin();
    const routes = new Elysia({ name: "csv-sse-routes" });
    routes.use(tenantDb);
    this.controller.register(routes);
    app.use(routes);
  }
}
