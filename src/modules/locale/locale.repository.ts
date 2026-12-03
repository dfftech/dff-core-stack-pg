import { and, count, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { LocaleSearchDto } from "./locale.dto.ts";
import { localeEntity, type LocaleEntity } from "./locale.entity.ts";

export class LocaleRepository extends DrizzleRepository<typeof localeEntity> {
  constructor(database: Database) {
    super(database, localeEntity);
  }

  async Save(entity: LocaleEntity, isNew: boolean, transaction?: ITransaction): Promise<LocaleEntity> {
    if (!isNew) {
      const db = this.Db(transaction);
      const idMatch = eq(localeEntity.id, entity.id);
      await db.update(localeEntity).set(entity).where(idMatch);
      return entity;
    }
    const inserted = await this.Create(entity, transaction);
    return inserted ?? entity;
  }

  SearchWhere(input: LocaleSearchDto): SQL | undefined {
    const table = localeEntity;
    const parts: SQL[] = [];
    if (input.active !== undefined) {
      const activeMatch = eq(table.active, input.active);
      parts.push(activeMatch);
    }
    if (input.searchTerm) {
      const term = `%${input.searchTerm}%`;
      const nameMatch = ilike(table.name, term);
      const idMatch = ilike(table.id, term);
      const localeMatch = ilike(table.locale, term);
      const match = or(nameMatch, idMatch, localeMatch);
      if (match) {
        parts.push(match);
      }
    }
    return parts.length ? and(...parts) : undefined;
  }

  async Search(
    input: LocaleSearchDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: LocaleEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = localeEntity;
    const where = this.SearchWhere(input);
    const orderBy = sql`${table.name} ASC`;
    const total = count();
    const totalSelect = { value: total };
    const rowsQuery = db.select().from(table).where(where).orderBy(orderBy).limit(limit).offset(skip);
    const totalQuery = db.select(totalSelect).from(table).where(where);
    const queries = [rowsQuery, totalQuery] as const;
    const [rows, totalRow] = await Promise.all(queries);
    const totalValue = totalRow[0]?.value ?? 0;
    return { rows, total: Number(totalValue) };
  }
}
