import { toEntityMapper, toViewMapper } from "shared-lib-pg";
import type { UploadFileSaveDto } from "./upload-file.dto.ts";
import type { UploadFileEntity } from "./upload-file.entity.ts";

export class UploadFileMapper {

  static FromDto(dto: UploadFileSaveDto, id: string, provider: string): Partial<UploadFileEntity> {
    const values = {
      id,
      name: dto.name.trim(),
      url: dto.url.trim(),
      status: dto.status?.trim() || "active",
      type: dto.type.trim(),
      provider,
      summary: dto.summary?.trim() || null,
      errorSummary: dto.errorSummary?.trim() || null,
      active: dto.active ?? true,
    };
    return toEntityMapper(values) as Partial<UploadFileEntity>;
  }

  static ToStatusPatch(status: string, summary?: string | null, errorSummary?: string | null): Partial<UploadFileEntity> {
    const values = {
      status: status.trim(),
      ...(summary !== undefined ? { summary: summary?.trim() || null } : {}),
      ...(errorSummary !== undefined ? { errorSummary: errorSummary?.trim() || null } : {}),
    };
    return toEntityMapper(values) as Partial<UploadFileEntity>;
  }

  static ToView(entity: UploadFileEntity): Record<string, unknown> {
    return toViewMapper(entity);
  }

  static ToViewList(entities: UploadFileEntity[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const entity of entities) {
      const view = UploadFileMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
