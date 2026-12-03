import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import { AddressDto, type AddressIdParams, type AddressSaveDto, type AddressSearchDto } from "./address.dto.ts";
import type { AddressService } from "./address.service.ts";

export class AddressController {
  private readonly service: AddressService;

  constructor(service: AddressService) {
    this.service = service;
  }

  async SaveAddress(context: { body: AddressSaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchAddresses(context: { body: AddressSearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdAddress(context: { params: AddressIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  register(app: Elysia): void {
    const saveAddress = this.SaveAddress.bind(this);
    const searchAddresses = this.SearchAddresses.bind(this);
    const entityByIdAddress = this.EntityByIdAddress.bind(this);
    const saveOptions = { body: AddressDto.SaveSchema };
    const searchOptions = { body: AddressDto.SearchSchema };
    const entityOptions = { params: AddressDto.IdParamsSchema };
    app.post("/address-save", saveOptions, saveAddress);
    app.post("/address-search", searchOptions, searchAddresses);
    app.get("/address-entity/:id", entityOptions, entityByIdAddress);
  }
}
