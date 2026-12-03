import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { AuthorizationDto, type AuthorizationIdParams, type AuthorizationQuery } from "./authorization.dto.ts";
import type { AuthorizationService } from "./authorization.service.ts";

export class AuthorizationController {
  private readonly service: AuthorizationService;

  constructor(service: AuthorizationService) {
    this.service = service;
  }

  async Authorization(context: { params: AuthorizationIdParams; query: AuthorizationQuery }): Promise<ResponseType> {
    const roles = this.service.ParseRoles(context.query.roles);
    if (roles.length === 0) {
      return { data: null, error: "INVALID_ROLES" };
    }
    const request = { persona: context.params.id, roles };
    const data = await this.service.MenuService(request);
    return { data };
  }

  register(app: Elysia): void {
    const authorization = this.Authorization.bind(this);
    const options = { params: AuthorizationDto.IdParamsSchema, query: AuthorizationDto.QuerySchema };
    app.get("/authorization/:id", options, authorization);
  }
}
