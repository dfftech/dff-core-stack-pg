import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { HealthDto, type HealthIdParams, type HealthQuery } from "./health.dto.ts";
import type { HealthService } from "./health.service.ts";

export class HealthController {
  private readonly service: HealthService;

  constructor(service: HealthService) {
    this.service = service;
  }

  async HealthCheck(context: { params: HealthIdParams; query: HealthQuery }): Promise<ResponseType> {
    const data = await this.service.CheckService(context.params.id, context.query.query);
    return { status: 200, data };
  }

  register(app: Elysia): void {
    const healthCheck = this.HealthCheck.bind(this);
    const healthOptions = { params: HealthDto.IdParamsSchema, query: HealthDto.QuerySchema };
    app.get("/health/:id", healthOptions, healthCheck);
  }
}
