import { and, arrayContains, count, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { ProfileSearchDto } from "./profile.dto.ts";
import { profileEntity, type ProfileEntity } from "./profile.entity.ts";

export class ProfileRepository extends DrizzleRepository<typeof profileEntity> {
  constructor(database: Database) {
    super(database, profileEntity);
  }

  async FindByEmail(email: string, transaction?: ITransaction): Promise<ProfileEntity | undefined> {
    const db = this.Db(transaction);
    const match = eq(profileEntity.email, email);
    const rows = await db.select().from(profileEntity).where(match).limit(1);
    return rows[0];
  }

  async FindByMobile(mobile: string, transaction?: ITransaction): Promise<ProfileEntity | undefined> {
    const db = this.Db(transaction);
    const match = eq(profileEntity.mobile, mobile);
    const rows = await db.select().from(profileEntity).where(match).limit(1);
    return rows[0];
  }

  async FindActiveById(id: string, transaction?: ITransaction): Promise<ProfileEntity | undefined> {
    const db = this.Db(transaction);
    const idMatch = eq(profileEntity.id, id);
    const notArchived = eq(profileEntity.is_archived, false);
    const where = and(idMatch, notArchived);
    const rows = await db.select().from(profileEntity).where(where).limit(1);
    return rows[0] as ProfileEntity | undefined;
  }

  async Save(entity: ProfileEntity, isUpdate: boolean, transaction?: ITransaction): Promise<ProfileEntity> {
    if (isUpdate) {
      await this.UpdateFields(entity.id, entity, transaction);
      return entity;
    }
    const inserted = await this.Create(entity, transaction);
    return inserted ?? entity;
  }

  async UpdateFields(id: string, values: Partial<ProfileEntity>, transaction?: ITransaction): Promise<void> {
    const db = this.Db(transaction);
    const idMatch = eq(profileEntity.id, id);
    await db.update(profileEntity).set(values).where(idMatch);
  }

  SearchWhere(input: ProfileSearchDto): SQL | undefined {
    const table = profileEntity;
    const notArchived = eq(table.is_archived, false);
    const parts: SQL[] = [notArchived];
    if (input.active !== undefined) {
      const match = eq(table.active, input.active);
      parts.push(match);
    }
    if (input.searchTerm) {
      const term = `%${input.searchTerm}%`;
      const nameMatch = ilike(table.name, term);
      const emailMatch = ilike(table.email, term);
      const mobileMatch = ilike(table.mobile, term);
      const nameLangMatch = sql`${table.name_lang}->>'en-US' ILIKE ${term}`;
      const match = or(nameMatch, emailMatch, mobileMatch, nameLangMatch);
      parts.push(match!);
    }
    if (input.filters) {
      try {
        const f = JSON.parse(input.filters) as Record<string, string>;
        if (f.email) {
          const match = eq(table.email, f.email);
          parts.push(match);
        }
        if (f.mobile) {
          const match = eq(table.mobile, f.mobile);
          parts.push(match);
        }
        if (f.persona) {
          const match = eq(table.persona, f.persona);
          parts.push(match);
        }
      } catch {}
    }
    return and(...parts);
  }

  async Search(
    input: ProfileSearchDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: ProfileEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = profileEntity;
    const where = this.SearchWhere(input);
    const order = input.order?.toUpperCase() === "ASC" ? sql`ASC` : sql`DESC`;
    const orderCol = input.orderBy === "name" ? table.name : table.updated_at;
    const orderBy = sql`${orderCol} ${order}`;
    const total = count();
    const totalSelect = { value: total };
    const rowsQuery = db.select().from(table).where(where).orderBy(orderBy).limit(limit).offset(skip);
    const totalQuery = db.select(totalSelect).from(table).where(where);
    const queries = [rowsQuery, totalQuery] as const;
    const [rows, totalRow] = await Promise.all(queries);
    const totalValue = totalRow[0]?.value ?? 0;
    return { rows, total: Number(totalValue) };
  }

  async SearchByRole(roleId: string, transaction?: ITransaction): Promise<ProfileEntity[]> {
    const db = this.Db(transaction);
    const table = profileEntity;
    const notArchived = eq(table.is_archived, false);
    const roleList = [roleId];
    const hasRole = arrayContains(table.roles, roleList);
    const where = and(notArchived, hasRole);
    const orderBy = sql`${table.updated_at} DESC`;
    return db.select().from(table).where(where).orderBy(orderBy);
  }
}
