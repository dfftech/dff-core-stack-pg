import { t } from "elysia";
import type { Static } from "shared-lib-pg";
import { searchFields } from "../../shared/search-fields.ts";

export class ProfileAddressDto {
  static readonly SaveSchema = t.Object({
    id: t.Optional(t.String()),
    profileId: t.String(),
    addressId: t.String(),
  });

  static readonly SearchSchema = t.Object({
    ...searchFields,
    order: t.Optional(t.String()),
    profileId: t.Optional(t.String()),
    addressId: t.Optional(t.String()),
  });

  static readonly IdParamsSchema = t.Object({ id: t.String() });
}

export type ProfileAddressSaveDto = Static<typeof ProfileAddressDto.SaveSchema>;

export type ProfileAddressSearchDto = Static<typeof ProfileAddressDto.SearchSchema>;

export type ProfileAddressIdParams = Static<typeof ProfileAddressDto.IdParamsSchema>;
