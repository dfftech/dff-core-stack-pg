import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { DELETED_SUCCESSFULLY, LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import {
  ProfileDto,
  type ProfileIdParams,
  type ProfileRoleDto,
  type ProfileRoleSearchDto,
  type ProfileSaveDto,
  type ProfileSearchDto,
} from "./profile.dto.ts";
import type { ProfileService } from "./profile.service.ts";

export class ProfileController {
  private readonly service: ProfileService;

  constructor(service: ProfileService) {
    this.service = service;
  }

  async SaveProfile(context: { body: ProfileSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchProfiles(context: { body: ProfileSearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdProfile(context: { params: ProfileIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async SearchProfileRoles(context: { body: ProfileRoleSearchDto }): Promise<ResponseType> {
    const data = await this.service.SearchByRoleService(context.body);
    return { data, total: data.length, status: LISTED_SUCCESSFULLY };
  }

  async AddProfileRole(context: { body: ProfileRoleDto }): Promise<ResponseType> {
    const data = await this.service.AddRoleService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async DeleteProfileRole(context: { body: ProfileRoleDto }): Promise<ResponseType> {
    const data = await this.service.DeleteRoleService(context.body);
    return { data, status: DELETED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const saveProfile = this.SaveProfile.bind(this);
    const searchProfiles = this.SearchProfiles.bind(this);
    const entityByIdProfile = this.EntityByIdProfile.bind(this);
    const searchProfileRoles = this.SearchProfileRoles.bind(this);
    const addProfileRole = this.AddProfileRole.bind(this);
    const deleteProfileRole = this.DeleteProfileRole.bind(this);
    const saveOptions = { body: ProfileDto.SaveSchema };
    const searchOptions = { body: ProfileDto.SearchSchema };
    const entityOptions = { params: ProfileDto.IdParamsSchema };
    const roleSearchOptions = { body: ProfileDto.RoleSearchSchema };
    const roleOptions = { body: ProfileDto.RoleSchema };
    app.post("/profile-save", saveOptions, saveProfile);
    app.post("/profile-search", searchOptions, searchProfiles);
    app.get("/profile-entity/:id", entityOptions, entityByIdProfile);
    app.post("/profile-role-search", roleSearchOptions, searchProfileRoles);
    app.post("/profile-role-add", roleOptions, addProfileRole);
    app.post("/profile-role-delete", roleOptions, deleteProfileRole);
  }
}
