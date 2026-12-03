import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import {
  MenuRoleDto,
  type MenuRoleIdParams,
  type MenuRoleIdQuery,
  type MenuRoleSaveDto,
  type SearchMenuRolesDto,
} from "./menu-role.dto.ts";
import type { MenuRoleService } from "./menu-role.service.ts";

export class MenuRoleController {
  private readonly service: MenuRoleService;

  constructor(service: MenuRoleService) {
    this.service = service;
  }

  async SaveMenuRole(context: { body: MenuRoleSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data };
  }

  async SearchMenuRoles(context: { body: SearchMenuRolesDto }): Promise<ResponseType> {
    const result = await this.service.SearchService(context.body);
    return { data: result.data, total: result.total };
  }

  async EntityByIdMenuRole(context: { params: MenuRoleIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async DeleteMenuRole(context: { query: MenuRoleIdQuery }): Promise<ResponseType> {
    const data = await this.service.DeleteService(context.query.id);
    return { data };
  }

  register(app: Elysia): void {
    const saveMenuRole = this.SaveMenuRole.bind(this);
    const searchMenuRoles = this.SearchMenuRoles.bind(this);
    const entityByIdMenuRole = this.EntityByIdMenuRole.bind(this);
    const deleteMenuRole = this.DeleteMenuRole.bind(this);
    const saveOptions = { body: MenuRoleDto.SaveSchema };
    const searchOptions = { body: MenuRoleDto.SearchSchema };
    const entityOptions = { params: MenuRoleDto.IdParamsSchema };
    const deleteOptions = { query: MenuRoleDto.IdQuerySchema };
    app.post("/menu-role-save", saveOptions, saveMenuRole);
    app.post("/menu-role-search", searchOptions, searchMenuRoles);
    app.get("/menu-role-entity/:id", entityOptions, entityByIdMenuRole);
    app.delete("/menu-role-delete", deleteOptions, deleteMenuRole);
  }
}
