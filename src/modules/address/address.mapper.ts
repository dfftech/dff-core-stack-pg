import { randomUUID } from "node:crypto";
import { toViewMapper } from "shared-lib-pg";
import type { AddressSaveDto } from "./address.dto.ts";
import type { AddressEntity } from "./address.entity.ts";

function trimOrNull(value?: string): string | null {
  return value ? String(value).trim() : null;
}

function toCoordinate(value?: number | null): number | null {
  const coordinate = value === undefined || value === null ? null : Number(value);
  return Number.isFinite(coordinate) ? coordinate : null;
}

export class AddressMapper {

  static FromDto(dto: AddressSaveDto): AddressEntity {
    const id = dto.id || randomUUID();
    const now = new Date();
    const address = String(dto.address);
    const type = String(dto.type);
    return {
      id,
      address: address.trim(),
      area: trimOrNull(dto.area),
      city: trimOrNull(dto.city),
      state: trimOrNull(dto.state),
      country: trimOrNull(dto.country),
      zipcode: trimOrNull(dto.zipCode),
      type: type.trim(),
      lat: toCoordinate(dto.lat),
      lng: toCoordinate(dto.lng),
      created_by: "System",
      updated_by: "System",
      created_at: now,
      updated_at: now,
    };
  }

  static ToView(entity: AddressEntity): Record<string, unknown> {
    return toViewMapper(entity);
  }

  static ToViewList(entities: AddressEntity[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const entity of entities) {
      const view = AddressMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
