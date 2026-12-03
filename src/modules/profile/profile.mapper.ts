import { toEntityMapper, toViewMapper } from "shared-lib-pg";
import type { ProfileSaveDto } from "./profile.dto.ts";
import type { ProfileEntity } from "./profile.entity.ts";

export class ProfileMapper {

  static FromDto(profileDto: Omit<ProfileSaveDto, "password" | "provider">): ProfileEntity {
    return toEntityMapper(profileDto) as ProfileEntity;
  }

  static ToView(entity: ProfileEntity | Record<string, unknown>): Record<string, unknown> {
    return toViewMapper(entity) as Record<string, unknown>;
  }

  static ToViewList(rows: Record<string, unknown>[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const row of rows) {
      const view = ProfileMapper.ToView(row);
      views.push(view);
    }
    return views;
  }
}
