import { and, count, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { AppConstantSearchDto } from "./app-constant.dto.ts";
import { appConstantEntity, type AppConstantEntity } from "./app-constant.entity.ts";

type AppConstantFilters = Record<string, string | boolean>;

function parseFilters(filters: string): AppConstantFilters | null {
  try {
    return JSON.parse(filters) as AppConstantFilters;
  } catch {
    return null;
  }
}

export class AppConstantRepository extends DrizzleRepository<typeof appConstantEntity> {
  constructor(database: Database) {
    super(database, appConstantEntity);
  }

  async Save(entity: AppConstantEntity, isNew: boolean, transaction?: ITransaction): Promise<AppConstantEntity> {
    const db = this.Db(transaction);
    if (!isNew) {
      const idMatch = eq(appConstantEntity.id, entity.id);
      await db.update(appConstantEntity).set(entity).where(idMatch);
      return entity;
    }
    const [inserted] = await db.insert(appConstantEntity).values(entity).returning();
    return inserted ?? entity;
  }

  async FindDataById(
    id: string,
    transaction?: ITransaction,
  ): Promise<{ data: Record<string, unknown>; active: boolean } | undefined> {
    const db = this.Db(transaction);
    const table = appConstantEntity;
    const columns = { data: table.data, active: table.active };
    const idMatch = eq(table.id, id);
    const rows = await db.select(columns).from(table).where(idMatch).limit(1);
    return rows[0];
  }

  async FindActiveByType(type: string, transaction?: ITransaction): Promise<AppConstantEntity[]> {
    const db = this.Db(transaction);
    const table = appConstantEntity;
    const typeMatch = eq(table.type, type);
    const activeMatch = eq(table.active, true);
    const where = and(typeMatch, activeMatch);
    const orderBy = sql`${table.code} ASC`;
    return db.select().from(table).where(where).orderBy(orderBy);
  }

  SearchWhere(input: AppConstantSearchDto): SQL | undefined {
    const table = appConstantEntity;
    const parts: SQL[] = [];
    if (input.active !== undefined) {
      const activeMatch = eq(table.active, input.active);
      parts.push(activeMatch);
    }
    if (input.searchTerm) {
      const term = `%${input.searchTerm}%`;
      const nameMatch = ilike(table.name, term);
      const codeMatch = ilike(table.code, term);
      const typeMatch = ilike(table.type, term);
      const match = or(nameMatch, codeMatch, typeMatch);
      if (match) {
        parts.push(match);
      }
    }
    if (input.filters) {
      const filters = parseFilters(input.filters);
      if (filters) {
        if (filters.type) {
          const typeValue = String(filters.type);
          const typeMatch = eq(table.type, typeValue);
          parts.push(typeMatch);
        }
        if (filters.code) {
          const codeValue = String(filters.code);
          const codeMatch = eq(table.code, codeValue);
          parts.push(codeMatch);
        }
      }
    }
    return parts.length ? and(...parts) : undefined;
  }

  async Search(
    input: AppConstantSearchDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: AppConstantEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = appConstantEntity;
    const where = this.SearchWhere(input);
    const orderBy = sql`${table.updated_at} DESC`;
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
