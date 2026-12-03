import type { RequestBodyType } from "dff-util";
import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class MappingEntityDto {

  static readonly EntityDataSchema = t.Object({
    type: t.String(),
    data: t.Any(),
  });

  static readonly BatchEntityDataSchema = t.Object({
    type: t.String(),
    items: t.Array(t.Any()),
  });
}

export type MappingEntityDataRequest = Static<typeof MappingEntityDto.EntityDataSchema>;

export type MappingBatchEntityDataRequest = Static<typeof MappingEntityDto.BatchEntityDataSchema>;

export type MappingRow = Record<string, any>;

export type MappingInput = RequestBodyType;

export type MappedEntityResult = {

  id: string;

  data: Record<string, unknown> | null;

  error?: string;
};
