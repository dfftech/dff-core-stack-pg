import { toEntityMapper, toViewMapper } from "shared-lib-pg";
import type { EnquirySaveDto } from "./enquiry.dto.ts";
import type { EnquiryEntity } from "./enquiry.entity.ts";

export class EnquiryMapper {

  static ToEntity(dto: EnquirySaveDto, id: string, existing: EnquiryEntity | null): EnquiryEntity {
    const values = { ...dto, id, active: dto.active ?? existing?.active ?? true };
    const mapped = toEntityMapper(values);
    return { ...(existing ?? {}), ...mapped } as EnquiryEntity;
  }

  static ToView(entity: EnquiryEntity): Record<string, unknown> {
    return toViewMapper(entity);
  }

  static ToViewList(entities: EnquiryEntity[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const entity of entities) {
      const view = EnquiryMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
