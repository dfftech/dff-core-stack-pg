import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { MappingSearchRequest } from "./mapping.dto.ts";
import { mappingEntity, type MappingEntity } from "./mapping.entity.ts";

export class MappingRepository extends DrizzleRepository<typeof mappingEntity> {
  constructor(database: Database) {
    super(database, mappingEntity);
  }

  async Save(entity: MappingEntity, isNew: boolean, transaction?: ITransaction): Promise<MappingEntity> {
    if (!isNew) {
      const db = this.Db(transaction);
      const idMatch = eq(mappingEntity.id, entity.id);
      await db.update(mappingEntity).set(entity).where(idMatch);
      return entity;
    }
    const inserted = await this.Create(entity, transaction);
    return inserted ?? entity;
  }

  SearchWhere(input: MappingSearchRequest): SQL | undefined {
    const table = mappingEntity;
    const parts: SQL[] = [];
    if (input.active !== undefined) {
      const activeMatch = eq(table.active, input.active);
      parts.push(activeMatch);
    }
    if (input.type) {
      const type = input.type.trim();
      const typeMatch = eq(table.type, type);
      parts.push(typeMatch);
    }
    if (input.searchTerm) {
      const term = `%${input.searchTerm}%`;
      const typeMatch = ilike(table.type, term);
      const entityFieldMatch = ilike(table.entity_field, term);
      const inputFieldMatch = ilike(table.input_field, term);
      const match = or(typeMatch, entityFieldMatch, inputFieldMatch);
      if (match) {
        parts.push(match);
      }
    }
    return parts.length ? and(...parts) : undefined;
  }

  async Search(
    input: MappingSearchRequest,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: MappingEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = mappingEntity;
    const where = this.SearchWhere(input);
    const orderBy = desc(table.updated_at);
    const total = count();
    const totalSelect = { value: total };
    const rowsQuery = db.select().from(table).where(where).orderBy(orderBy).limit(limit).offset(skip);
    const totalQuery = db.select(totalSelect).from(table).where(where);
    const queries = [rowsQuery, totalQuery] as const;
    const [rows, totalRow] = await Promise.all(queries);
    const totalValue = totalRow[0]?.value ?? 0;
    return { rows, total: Number(totalValue) };
  }

  async FindActiveByType(type: string, transaction?: ITransaction): Promise<MappingEntity[]> {
    const db = this.Db(transaction);
    const table = mappingEntity;
    const typeMatch = eq(table.type, type);
    const activeMatch = eq(table.active, true);
    const where = and(typeMatch, activeMatch);
    return db.select().from(table).where(where).orderBy(table.entity_field, table.input_field);
  }
}
