import { and, count, eq, ilike, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { ProfileHashSearchDto } from "./profile-hash.dto.ts";
import { profileHashEntity, type ProfileHashEntity } from "./profile-hash.entity.ts";

export class ProfileHashRepository extends DrizzleRepository<typeof profileHashEntity> {
  constructor(database: Database) {
    super(database, profileHashEntity);
  }

  async Save(entity: ProfileHashEntity, isUpdate: boolean, transaction?: ITransaction): Promise<ProfileHashEntity> {
    if (isUpdate) {
      const db = this.Db(transaction);
      const idMatch = eq(profileHashEntity.id, entity.id);
      await db.update(profileHashEntity).set(entity).where(idMatch);
      return entity;
    }
    const inserted = await this.Create(entity, transaction);
    return inserted ?? entity;
  }

  SearchWhere(input: ProfileHashSearchDto): SQL | undefined {
    const table = profileHashEntity;
    const parts: SQL[] = [];
    if (input.searchTerm) {
      const pattern = `%${input.searchTerm}%`;
      const match = ilike(table.provider, pattern);
      parts.push(match);
    }
    if (input.filters) {
      try {
        const f = JSON.parse(input.filters) as Record<string, string>;
        if (f.provider) {
          const match = eq(table.provider, f.provider);
          parts.push(match);
        }
        if (f.id) {
          const match = eq(table.id, f.id);
          parts.push(match);
        }
      } catch {}
    }
    return parts.length ? and(...parts) : undefined;
  }

  async Search(
    input: ProfileHashSearchDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: Record<string, unknown>[]; total: number }> {
    const db = this.Db(transaction);
    const table = profileHashEntity;
    const where = this.SearchWhere(input);
    const columns = {
      id: table.id,
      created_at: table.created_at,
      created_by: table.created_by,
      updated_at: table.updated_at,
      updated_by: table.updated_by,
      provider: table.provider,
    };
    const orderBy = sql`${table.updated_at} DESC`;
    const total = count();
    const totalSelect = { value: total };
    const rowsQuery = db.select(columns).from(table).where(where).orderBy(orderBy).limit(limit).offset(skip);
    const totalQuery = db.select(totalSelect).from(table).where(where);
    const queries = [rowsQuery, totalQuery] as const;
    const [rows, totalRow] = await Promise.all(queries);
    const totalValue = totalRow[0]?.value ?? 0;
    return { rows, total: Number(totalValue) };
  }
}
