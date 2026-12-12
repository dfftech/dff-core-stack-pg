import { and, count, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { LocaleSearchDto } from "./locale.dto.ts";
import { localeEntity, type LocaleEntity } from "./locale.entity.ts";

export type LocaleBasicRow = Pick<LocaleEntity, "id" | "lang" | "country" | "name" | "dir" | "locale" | "active">;

export class LocaleRepository extends DrizzleRepository<typeof localeEntity> {
  constructor(database: Database) {
    super(database, localeEntity);
  }

  async FindActiveBasic(transaction?: ITransaction): Promise<LocaleBasicRow[]> {
      const db = this.Db(transaction);
    const table = localeEntity;
    const columns = {
      id: table.id,
      lang: table.lang,
      country: table.country,
      name: table.name,
      dir: table.dir,
      locale: table.locale,
      active: table.active,
    };
    const activeMatch = eq(table.active, true);
    const orderBy = sql`${table.name} ASC`;
    return db.select(columns).from(table).where(activeMatch).orderBy(orderBy);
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

