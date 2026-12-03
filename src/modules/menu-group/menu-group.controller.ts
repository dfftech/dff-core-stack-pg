import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import {
  MenuGroupDto,
  type MenuGroupIdParams,
  type MenuGroupIdQuery,
  type MenuGroupSaveDto,
  type SearchMenuGroupsDto,
} from "./menu-group.dto.ts";
import type { MenuGroupService } from "./menu-group.service.ts";

export class MenuGroupController {
  private readonly service: MenuGroupService;

  constructor(service: MenuGroupService) {
    this.service = service;
  }

  async SaveMenuGroup(context: { body: MenuGroupSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data };
  }

  async SearchMenuGroups(context: { body: SearchMenuGroupsDto }): Promise<ResponseType> {
    const result = await this.service.SearchService(context.body);
    return { data: result.data, total: result.total };
  }

  async EntityByIdMenuGroup(context: { params: MenuGroupIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async DeleteMenuGroup(context: { query: MenuGroupIdQuery }): Promise<ResponseType> {
    const data = await this.service.DeleteService(context.query.id);
    return { data };
  }

  register(app: Elysia): void {
    const saveMenuGroup = this.SaveMenuGroup.bind(this);
    const searchMenuGroups = this.SearchMenuGroups.bind(this);
    const entityByIdMenuGroup = this.EntityByIdMenuGroup.bind(this);
    const deleteMenuGroup = this.DeleteMenuGroup.bind(this);
    const saveOptions = { body: MenuGroupDto.SaveSchema };
    const searchOptions = { body: MenuGroupDto.SearchSchema };
    const entityOptions = { params: MenuGroupDto.IdParamsSchema };
    const deleteOptions = { query: MenuGroupDto.IdQuerySchema };
    app.post("/menu-group-save", saveOptions, saveMenuGroup);
    app.post("/menu-group-search", searchOptions, searchMenuGroups);
    app.get("/menu-group-entity/:id", entityOptions, entityByIdMenuGroup);
    app.delete("/menu-group-delete", deleteOptions, deleteMenuGroup);
  }
}
