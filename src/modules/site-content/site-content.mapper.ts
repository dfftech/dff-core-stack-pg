import { toViewMapper } from "shared-lib-pg";
import type { SiteContentSaveDto } from "./site-content.dto.ts";
import type { SiteContentEntity } from "./site-content.entity.ts";

export class SiteContentMapper {

  static ToEntity(
    dto: SiteContentSaveDto,
    id: string,
    type: string,
    lang: string,
    existing: SiteContentEntity | null,
  ): SiteContentEntity {
    return {
      ...(existing ?? {}),
      id,
      type,
      version: dto.version,
      lang,
      content: dto.content,
      priority: dto.priority ?? existing?.priority ?? 0,
      active: dto.active ?? existing?.active ?? false,
    } as SiteContentEntity;
  }

  static ToView(entity: SiteContentEntity): Record<string, unknown> {
    return toViewMapper(entity);
  }

  static ToViewList(entities: SiteContentEntity[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const entity of entities) {
      const view = SiteContentMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
