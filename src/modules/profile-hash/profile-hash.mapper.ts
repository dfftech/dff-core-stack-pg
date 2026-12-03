import { toEntityMapper, toViewMapper } from "shared-lib-pg";
import type { ProfileHashSaveDto } from "./profile-hash.dto.ts";
import type { ProfileHashEntity } from "./profile-hash.entity.ts";

export class ProfileHashMapper {

  static FromDto(dto: ProfileHashSaveDto): ProfileHashEntity {
    const { password: _pw, ...rest } = dto;
    return toEntityMapper(rest) as ProfileHashEntity;
  }

  static ToView(entity: ProfileHashEntity): Record<string, unknown> {
    const view = toViewMapper(entity) as Record<string, unknown>;
    delete view.hashData;
    delete view.hashSalt;
    return view;
  }

  static ToViewList(rows: Record<string, unknown>[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const row of rows) {
      const view = toViewMapper(row) as Record<string, unknown>;
      views.push(view);
    }
    return views;
  }
}
