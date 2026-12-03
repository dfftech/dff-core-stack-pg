import { and, count, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { AppSettingSearchDto } from "./app-setting.dto.ts";
import { appSettingEntity, type AppSettingEntity } from "./app-setting.entity.ts";

export class AppSettingRepository extends DrizzleRepository<typeof appSettingEntity> {
  constructor(database: Database) {
    super(database, appSettingEntity);
  }

  async FindDataById(
    id: string,
    transaction?: ITransaction,
  ): Promise<{ data: Record<string, unknown>; active: boolean } | undefined> {
    const db = this.Db(transaction);
    const table = appSettingEntity;
    const idMatch = eq(table.id, id);
    const columns = { data: table.data, active: table.active };
    const rows = await db.select(columns).from(table).where(idMatch).limit(1);
    return rows[0];
  }

  async FindActiveByType(type: string, transaction?: ITransaction): Promise<AppSettingEntity[]> {
    const db = this.Db(transaction);
    const table = appSettingEntity;
    const typeMatch = eq(table.type, type);
    const activeMatch = eq(table.active, true);
    const where = and(typeMatch, activeMatch);
    const orderBy = sql`${table.code} ASC`;
    return db.select().from(table).where(where).orderBy(orderBy);
  }

  async Save(entity: AppSettingEntity, isNew: boolean, transaction?: ITransaction): Promise<AppSettingEntity> {
    const db = this.Db(transaction);
    const table = appSettingEntity;
    if (!isNew) {
      const idMatch = eq(table.id, entity.id);
      await db.update(table).set(entity).where(idMatch);
      return entity;
    }
    const [inserted] = await db.insert(table).values(entity).returning();
    return inserted ?? entity;
  }

  SearchWhere(input: AppSettingSearchDto): SQL | undefined {
    const table = appSettingEntity;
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
      try {
        const f = JSON.parse(input.filters) as Record<string, string | boolean>;
        if (f.type) {
          const typeValue = String(f.type);
          const typeMatch = eq(table.type, typeValue);
          parts.push(typeMatch);
        }
        if (f.code) {
          const codeValue = String(f.code);
          const codeMatch = eq(table.code, codeValue);
          parts.push(codeMatch);
        }
        if (f.isPublic !== undefined) {
          const isPublic = f.isPublic === true || f.isPublic === "true";
          const publicMatch = eq(table.is_public, isPublic);
          parts.push(publicMatch);
        }
      } catch {}
    }
    return parts.length ? and(...parts) : undefined;
  }

  async Search(
    input: AppSettingSearchDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: AppSettingEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = appSettingEntity;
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
