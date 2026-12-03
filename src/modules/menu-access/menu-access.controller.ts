import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import {
  MenuAccessDto,
  type BulkCreateMenuAccessDto,
  type CheckAccessDto,
  type MenuAccessIdParams,
  type MenuAccessIdQuery,
  type MenuAccessSaveDto,
  type SearchMenuAccessDto,
} from "./menu-access.dto.ts";
import type { MenuAccessService } from "./menu-access.service.ts";

export class MenuAccessController {
  private readonly service: MenuAccessService;

  constructor(service: MenuAccessService) {
    this.service = service;
  }

  async SaveMenuAccess(context: { body: MenuAccessSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data };
  }

  async SearchMenuAccess(context: { body: SearchMenuAccessDto }): Promise<ResponseType> {
    const result = await this.service.SearchService(context.body);
    return { data: result.data, total: result.total };
  }

  async EntityByIdMenuAccess(context: { params: MenuAccessIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async BulkCreateMenuAccess(context: { body: BulkCreateMenuAccessDto }): Promise<ResponseType> {
    const data = await this.service.BulkCreateMenuAccessService(context.body);
    return { data };
  }

  async CheckAccess(context: { body: CheckAccessDto }): Promise<ResponseType> {
    const data = await this.service.CheckAccessService(context.body);
    return { data };
  }

  async DeleteMenuAccess(context: { query: MenuAccessIdQuery }): Promise<ResponseType> {
    const data = await this.service.DeleteService(context.query.id);
    return { data };
  }

  register(app: Elysia): void {
    const saveMenuAccess = this.SaveMenuAccess.bind(this);
    const searchMenuAccess = this.SearchMenuAccess.bind(this);
    const entityByIdMenuAccess = this.EntityByIdMenuAccess.bind(this);
    const bulkCreateMenuAccess = this.BulkCreateMenuAccess.bind(this);
    const checkAccess = this.CheckAccess.bind(this);
    const deleteMenuAccess = this.DeleteMenuAccess.bind(this);
    const saveOptions = { body: MenuAccessDto.SaveSchema };
    const searchOptions = { body: MenuAccessDto.SearchSchema };
    const entityOptions = { params: MenuAccessDto.IdParamsSchema };
    const bulkCreateOptions = { body: MenuAccessDto.BulkCreateSchema };
    const checkAccessOptions = { body: MenuAccessDto.CheckAccessSchema };
    const deleteOptions = { query: MenuAccessDto.IdQuerySchema };
    app.post("/menu-access-save", saveOptions, saveMenuAccess);
    app.post("/menu-access-search", searchOptions, searchMenuAccess);
    app.get("/menu-access-entity/:id", entityOptions, entityByIdMenuAccess);
    app.post("/menu-access-bulk-create", bulkCreateOptions, bulkCreateMenuAccess);
    app.post("/menu-access-check-access", checkAccessOptions, checkAccess);
    app.delete("/menu-access-delete", deleteOptions, deleteMenuAccess);
  }
}
