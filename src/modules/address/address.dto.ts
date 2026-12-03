import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class AddressDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    address: t.String(),
    area: t.Optional(t.String()),
    city: t.Optional(t.String()),
    state: t.Optional(t.String()),
    country: t.Optional(t.String()),
    zipCode: t.Optional(t.String()),
    type: t.String(),
    lat: t.Optional(t.Number()),
    lng: t.Optional(t.Number()),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
    type: t.Optional(t.String()),
    zipCode: t.Optional(t.String()),
    area: t.Optional(t.String()),
    city: t.Optional(t.String()),
    state: t.Optional(t.String()),
    country: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type AddressSaveDto = Static<typeof AddressDto.SaveSchema>;

export type AddressSearchDto = Static<typeof AddressDto.SearchSchema>;

export type AddressIdParams = Static<typeof AddressDto.IdParamsSchema>;
