import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import {
  ProfileHashDto,
  type ProfileHashIdParams,
  type ProfileHashSaveDto,
  type ProfileHashSearchDto,
} from "./profile-hash.dto.ts";
import type { ProfileHashService } from "./profile-hash.service.ts";

export class ProfileHashController {
  private readonly service: ProfileHashService;

  constructor(service: ProfileHashService) {
    this.service = service;
  }

  async SaveProfileHash(context: { body: ProfileHashSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchProfileHashes(context: { body: ProfileHashSearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdProfileHash(context: { params: ProfileHashIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  register(app: Elysia): void {
    const saveProfileHash = this.SaveProfileHash.bind(this);
    const searchProfileHashes = this.SearchProfileHashes.bind(this);
    const entityByIdProfileHash = this.EntityByIdProfileHash.bind(this);
    const saveOptions = { body: ProfileHashDto.SaveSchema };
    const searchOptions = { body: ProfileHashDto.SearchSchema };
    const entityOptions = { params: ProfileHashDto.IdParamsSchema };
    app.post("/profile-hash-save", saveOptions, saveProfileHash);
    app.post("/profile-hash-search", searchOptions, searchProfileHashes);
    app.get("/profile-hash-entity/:id", entityOptions, entityByIdProfileHash);
  }
}
