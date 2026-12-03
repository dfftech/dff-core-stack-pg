import { toEntityMapper, toViewMapper } from "shared-lib-pg";
import type { AppSettingSaveDto } from "./app-setting.dto.ts";
import type { AppSettingEntity } from "./app-setting.entity.ts";

export class AppSettingMapper {

  static FromDto(dto: AppSettingSaveDto): AppSettingEntity {
    const id = dto.id || `${dto.type}_${dto.code}`;
    const { data: settingData, ...rest } = dto;
    const values = {
      ...rest,
      id,
      active: dto.active ?? true,
      isPublic: dto.isPublic ?? false,
    };
    const mapped = toEntityMapper(values) as AppSettingEntity;
    const data = (settingData ?? {}) as Record<string, unknown>;
    return { ...mapped, data } as AppSettingEntity;
  }

  static ToView(entity: AppSettingEntity): Record<string, unknown> {
    const view = toViewMapper(entity) as Record<string, unknown>;
    return { ...view, data: entity.data };
  }

  static ToViewList(entities: AppSettingEntity[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const entity of entities) {
      const view = AppSettingMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
