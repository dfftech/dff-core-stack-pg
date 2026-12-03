import { LangCountryCode, toEntityMapper, toViewMapper } from "dff-util";
import type { LocaleSaveDto } from "./locale.dto.ts";
import type { LocaleEntity } from "./locale.entity.ts";

export class LocaleMapper {

  static FromLocale(dto: LocaleSaveDto): LocaleEntity {
    const id = String(dto.id || dto.lang);
    const meta = LangCountryCode(id);
    const withId = { ...dto, id };
    const mapped = toEntityMapper(withId) as Record<string, unknown>;
    const idParts = id.split("-");

    const lang = String(mapped.lang || meta.lang.split("-")[0] || idParts[0]);
    const now = new Date();
    return {
      id,
      lang: lang.toLowerCase(),
      country: String(mapped.country || meta.country || idParts[1] || ""),
      name: String(mapped.name || dto.name || meta.name),
      dir: String(mapped.dir || dto.dir || meta.dir || "ltr"),
      locale: String(mapped.locale || dto.locale || meta.locale || meta.name),
      active: dto.active ?? true,
      created_by: "System",
      updated_by: "System",
      created_at: now,
      updated_at: now,
    } as LocaleEntity;
  }

  static ToView(entity: LocaleEntity): Record<string, unknown> {
    return toViewMapper(entity);
  }

  static ToViewList(entities: LocaleEntity[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const entity of entities) {
      const view = LocaleMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
