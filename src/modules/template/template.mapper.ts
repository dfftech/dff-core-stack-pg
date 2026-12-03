import { toEntityMapper, toViewMapper } from "shared-lib-pg";
import type { TemplateSaveDto } from "./template.dto.ts";
import type { TemplateEntity } from "./template.entity.ts";

export const DEFAULT_LANG = "en-US";

export class TemplateMapper {

  static FromDto(dto: TemplateSaveDto): TemplateEntity {
    const mapped = toEntityMapper(dto) as Record<string, unknown>;
    const lang = String(dto.lang || mapped.lang || DEFAULT_LANG);
    const name = String(mapped.name ?? dto.name);
    const id = String(dto.id || mapped.id || `${name}_${lang}`);
    const content = String(mapped.content ?? dto.content);
    const active = Boolean(dto.active ?? true);
    const channel = String(dto.channel || mapped.channel || "email");
    const subject = dto.subject != null ? String(dto.subject) : mapped.subject != null ? String(mapped.subject) : null;
    const createdOn = new Date();
    const updatedOn = new Date();
    return {
      id,
      name,
      lang,
      channel,
      subject,
      content,
      active,
      createdBy: "System",
      createdOn,
      updatedBy: "System",
      updatedOn,
    };
  }

  static ToView(entity: TemplateEntity): Record<string, unknown> {
    return toViewMapper(entity);
  }

  static ToViewList(entities: TemplateEntity[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const entity of entities) {
      const view = TemplateMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
