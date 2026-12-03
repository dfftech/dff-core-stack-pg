import { and, count, eq, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { TranslationSearchDto } from "./translation.dto.ts";
import { translationEntity, type TranslationEntity } from "./translation.entity.ts";

const LANG_PATTERN = /^[a-zA-Z]{2}-[a-zA-Z]{2}$/;

function parseTypes(type?: string): string[] {
  if (!type) {
    return [];
  }
  const types: string[] = [];
  const items = type.split(",");
  for (const item of items) {
    const trimmed = item.trim();
    if (trimmed) {
      types.push(trimmed);
    }
  }
  return types;
}

export class TranslationRepository extends DrizzleRepository<typeof translationEntity> {
  constructor(database: Database) {
    super(database, translationEntity);
  }

  async Save(entity: TranslationEntity, isNew: boolean, transaction?: ITransaction): Promise<TranslationEntity> {
    if (!isNew) {
      const db = this.Db(transaction);
      const idMatch = eq(translationEntity.id, entity.id);
      await db.update(translationEntity).set(entity).where(idMatch);
      return entity;
    }
    const inserted = await this.Create(entity, transaction);
    return inserted ?? entity;
  }

  TypeLangWhere(type?: string, lang?: string): SQL[] | { error: string } {
    const table = translationEntity;
    const types = parseTypes(type);
    if (lang && !LANG_PATTERN.test(lang)) {
      return { error: "INVALID_LANG" };
    }
    const parts: SQL[] = [];
    if (types.length === 1) {
      const typeMatch = eq(table.type, types[0]);
      parts.push(typeMatch);
    }
    if (types.length > 1) {
      const typeMatch = inArray(table.type, types);
      parts.push(typeMatch);
    }
    if (lang) {
      const langMatch = sql`${table.data} ? ${lang}`;
      parts.push(langMatch);
    }
    return parts;
  }

  SearchWhere(input: TranslationSearchDto): SQL | { error: string } | undefined {
    const table = translationEntity;
    const typed = this.TypeLangWhere(input.type, input.lang);
    if (!Array.isArray(typed)) {
      return typed;
    }
    const parts: SQL[] = [...typed];
    if (input.active !== undefined) {
      const activeMatch = eq(table.active, input.active);
      parts.push(activeMatch);
    }
    if (input.searchTerm) {
      const term = `%${input.searchTerm}%`;
      const keyMatch = ilike(table.key, term);
      const typeMatch = ilike(table.type, term);
      const idMatch = ilike(table.id, term);
      const dataMatch = sql`${table.data}::text ILIKE ${term}`;
      const match = or(keyMatch, typeMatch, idMatch, dataMatch);
      if (match) {
        parts.push(match);
      }
    }
    if (input.filters) {
      try {
        const f = JSON.parse(input.filters) as Record<string, string>;
        if (f.type) {
          const filterType = String(f.type);
          const typeMatch = eq(table.type, filterType);
          parts.push(typeMatch);
        }
        if (f.key) {
          const filterKey = String(f.key);
          const keyMatch = eq(table.key, filterKey);
          parts.push(keyMatch);
        }
        if (f.lang) {
          const filterLang = String(f.lang);
          const langMatch = sql`${table.data} ? ${filterLang}`;
          parts.push(langMatch);
        }
      } catch {}
    }
    return parts.length ? and(...parts) : undefined;
  }

  async Search(
    where: SQL | undefined,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: TranslationEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = translationEntity;
    const orderBy = sql`${table.updatedOn} DESC`;
    const total = count();
    const totalSelect = { value: total };
    const rowsQuery = db.select().from(table).where(where).orderBy(orderBy).limit(limit).offset(skip);
    const totalQuery = db.select(totalSelect).from(table).where(where);
    const queries = [rowsQuery, totalQuery] as const;
    const [rows, totalRow] = await Promise.all(queries);
    const totalValue = totalRow[0]?.value ?? 0;
    return { rows, total: Number(totalValue) };
  }

  async FindActiveByType(common: boolean, transaction?: ITransaction): Promise<TranslationEntity[]> {
    const db = this.Db(transaction);
    const table = translationEntity;
    const typeCond = common ? eq(table.type, "common") : ne(table.type, "common");
    const activeMatch = eq(table.active, true);
    const where = and(activeMatch, typeCond);
    return db.select().from(table).where(where);
  }

  async FindData(typed: SQL[], transaction?: ITransaction): Promise<TranslationEntity[]> {
    const db = this.Db(transaction);
    const table = translationEntity;
    const activeMatch = eq(table.active, true);
    const parts: SQL[] = [...typed, activeMatch];
    const where = and(...parts);
    const orderBy = sql`${table.type} ASC, ${table.key} ASC`;
    return db.select().from(table).where(where).orderBy(orderBy);
  }

  async FindActive(transaction?: ITransaction): Promise<TranslationEntity[]> {
    const db = this.Db(transaction);
    const activeMatch = eq(translationEntity.active, true);
    return db.select().from(translationEntity).where(activeMatch);
  }
}
