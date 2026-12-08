import { toEntityMapper, toViewMapper } from "shared-lib-pg";
import type { EnquirySaveDto } from "./enquiry.dto.ts";
import type { EnquiryEntity } from "./enquiry.entity.ts";

export const DEFAULT_ENQUIRY_TYPE = "contact_us";

export class EnquiryMapper {
  static NormalizeType(value: string | null | undefined): string {
    const text = (value ?? "").trim().toLowerCase();
    return text || DEFAULT_ENQUIRY_TYPE;
  }

  static ToEntity(dto: EnquirySaveDto, id: string, existing: EnquiryEntity | null): EnquiryEntity {
    const type = EnquiryMapper.NormalizeType(dto.type ?? existing?.type);
    const values = { ...dto, id, type, active: dto.active ?? existing?.active ?? true };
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
