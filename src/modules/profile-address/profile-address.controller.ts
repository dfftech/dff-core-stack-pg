import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import {
  ProfileAddressDto,
  type ProfileAddressIdParams,
  type ProfileAddressSaveDto,
  type ProfileAddressSearchDto,
} from "./profile-address.dto.ts";
import type { ProfileAddressService } from "./profile-address.service.ts";

export class ProfileAddressController {
  private readonly service: ProfileAddressService;

  constructor(service: ProfileAddressService) {
    this.service = service;
  }

  async SaveProfileAddress(context: { body: ProfileAddressSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchProfileAddresses(context: { body: ProfileAddressSearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdProfileAddress(context: { params: ProfileAddressIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  register(app: Elysia): void {
    const saveProfileAddress = this.SaveProfileAddress.bind(this);
    const searchProfileAddresses = this.SearchProfileAddresses.bind(this);
    const entityByIdProfileAddress = this.EntityByIdProfileAddress.bind(this);
    const saveOptions = { body: ProfileAddressDto.SaveSchema };
    const searchOptions = { body: ProfileAddressDto.SearchSchema };
    const entityOptions = { params: ProfileAddressDto.IdParamsSchema };
    app.post("/profile-address-save", saveOptions, saveProfileAddress);
    app.post("/profile-address-search", searchOptions, searchProfileAddresses);
    app.get("/profile-address-entity/:id", entityOptions, entityByIdProfileAddress);
  }
}
