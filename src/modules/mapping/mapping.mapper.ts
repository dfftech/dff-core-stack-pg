import { AppCodeByType, toViewMapper } from "dff-util";
import type { MappingSaveDto } from "./mapping.dto.ts";
import type { MappingEntity } from "./mapping.entity.ts";

export class MappingMapper {

  static BuildId(dto: MappingSaveDto): string {
    const inputPart = dto.inputField?.trim() || "NA";
    const name = `${dto.entityField}_${inputPart}`;

    const type = dto.type as unknown as null;
    return AppCodeByType(name, type);
  }

  static NormalizeCompute(compute: unknown): string[] | null {
    if (!Array.isArray(compute)) return null;
    const values: string[] = [];
    for (const v of compute) {
      const text = String(v ?? "");
      const trimmed = text.trim();
      if (trimmed) values.push(trimmed);
    }
    return values.length ? values : null;
  }

  static ToView(entity: MappingEntity): Record<string, unknown> {
    return toViewMapper(entity);
  }

  static ToViewList(entities: MappingEntity[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const entity of entities) {
      const view = MappingMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
