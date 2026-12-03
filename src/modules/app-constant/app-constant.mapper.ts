import { toEntityMapper, toViewMapper } from "shared-lib-pg";
import type { AppConstantSaveDto } from "./app-constant.dto.ts";
import type { AppConstantEntity } from "./app-constant.entity.ts";

export class AppConstantMapper {

  static ToId(dto: AppConstantSaveDto): string {
    return `${dto.type}_${dto.code}`;
  }

  static FromDto(dto: AppConstantSaveDto): AppConstantEntity {
    const id = AppConstantMapper.ToId(dto);
    const { data: constantData, ...rest } = dto;
    const values = { ...rest, id, active: dto.active ?? true };
    const mapped = toEntityMapper(values) as AppConstantEntity;
    const data = (constantData ?? {}) as Record<string, unknown>;
    return { ...mapped, data } as AppConstantEntity;
  }

  static ToView(entity: AppConstantEntity): Record<string, unknown> {
    const view = toViewMapper(entity);
    return { ...view, data: entity.data };
  }

  static ToViewList(entities: AppConstantEntity[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const entity of entities) {
      const view = AppConstantMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
