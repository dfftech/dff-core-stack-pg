import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LOADED_SUCCESSFULLY } from "shared-lib-pg";
import { asParams } from "../../shared/query-helper.ts";
import { QueryLoadDto, type QueryLoadIdParams, type QueryLoadQuery } from "./query-load.dto.ts";
import type { QueryLoadService } from "./query-load.service.ts";

export class QueryLoadController {
  private readonly service: QueryLoadService;

  constructor(service: QueryLoadService) {
    this.service = service;
  }

  async QueryLoad(context: { params: QueryLoadIdParams; query: QueryLoadQuery }): Promise<ResponseType> {
    const request = { id: context.params.id, query: context.query.query };
    const paramObj = asParams(request);
    const data = await this.service.LoadService(request.id, paramObj);
    return { data, status: LOADED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const queryLoad = this.QueryLoad.bind(this);
    const loadOptions = { params: QueryLoadDto.IdParamsSchema, query: QueryLoadDto.QuerySchema };
    app.get("/query-load/:id", loadOptions, queryLoad);
  }
}
