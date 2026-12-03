import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import {
  MenuLinkDto,
  type MenuLinkIdParams,
  type MenuLinkIdQuery,
  type MenuLinkSaveDto,
  type SearchMenuLinksDto,
} from "./menu-link.dto.ts";
import type { MenuLinkService } from "./menu-link.service.ts";

export class MenuLinkController {
  private readonly service: MenuLinkService;

  constructor(service: MenuLinkService) {
    this.service = service;
  }

  async SaveMenuLink(context: { body: MenuLinkSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data };
  }

  async SearchMenuLinks(context: { body: SearchMenuLinksDto }): Promise<ResponseType> {
    const result = await this.service.SearchService(context.body);
    return { data: result.data, total: result.total };
  }

  async EntityByIdMenuLink(context: { params: MenuLinkIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async DeleteMenuLink(context: { query: MenuLinkIdQuery }): Promise<ResponseType> {
    const data = await this.service.DeleteService(context.query.id);
    return { data };
  }

  register(app: Elysia): void {
    const saveMenuLink = this.SaveMenuLink.bind(this);
    const searchMenuLinks = this.SearchMenuLinks.bind(this);
    const entityByIdMenuLink = this.EntityByIdMenuLink.bind(this);
    const deleteMenuLink = this.DeleteMenuLink.bind(this);
    const saveOptions = { body: MenuLinkDto.SaveSchema };
    const searchOptions = { body: MenuLinkDto.SearchSchema };
    const entityOptions = { params: MenuLinkDto.IdParamsSchema };
    const deleteOptions = { query: MenuLinkDto.IdQuerySchema };
    app.post("/menu-link-save", saveOptions, saveMenuLink);
    app.post("/menu-link-search", searchOptions, searchMenuLinks);
    app.get("/menu-link-entity/:id", entityOptions, entityByIdMenuLink);
    app.delete("/menu-link-delete", deleteOptions, deleteMenuLink);
  }
}
