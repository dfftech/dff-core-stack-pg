import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY } from "shared-lib-pg";
import { asParams } from "../../shared/query-helper.ts";
import {
  QueryListDto,
  type QueryListIdParams,
  type QueryListQuery,
  type QueryListRequest,
} from "./query-list.dto.ts";
import type { QueryListService } from "./query-list.service.ts";

export class QueryListController {
  private readonly service: QueryListService;

  constructor(service: QueryListService) {
    this.service = service;
  }

  async QueryList(context: { params: QueryListIdParams; query: QueryListQuery }): Promise<ResponseType> {
    const request = { ...context.query, id: context.params.id } as QueryListRequest;
    const paramObj = asParams(request);
    const { rows, col, limit, skip } = await this.service.ListService(request.id, paramObj, request);
    return { data: { rows, col }, limit, skip, status: LISTED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const queryList = this.QueryList.bind(this);
    const listOptions = { params: QueryListDto.IdParamsSchema, query: QueryListDto.QuerySchema };
    app.get("/query-list/:id", listOptions, queryList);
  }
}
