import { toEntityMapper, toViewMapper } from "shared-lib-pg";
import type { ProfileAddressSaveDto } from "./profile-address.dto.ts";
import type { ProfileAddressEntity } from "./profile-address.entity.ts";

export class ProfileAddressMapper {

  static FromDto(dto: ProfileAddressSaveDto, id: string): ProfileAddressEntity {
    const profileId = String(dto.profileId);
    const addressId = String(dto.addressId);
    const values = { ...dto, id, profileId: profileId.trim(), addressId: addressId.trim() };
    return toEntityMapper(values) as ProfileAddressEntity;
  }

  static ToView(entity: ProfileAddressEntity | Record<string, unknown>): Record<string, unknown> {
    return toViewMapper(entity) as Record<string, unknown>;
  }

  static ToViewList(rows: Record<string, unknown>[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const row of rows) {
      const view = ProfileAddressMapper.ToView(row);
      views.push(view);
    }
    return views;
  }
}
