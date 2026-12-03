import { and, count, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import { addressEntity } from "../address/address.entity.ts";
import type { ProfileAddressSearchDto } from "./profile-address.dto.ts";
import { profileAddressEntity, type ProfileAddressEntity } from "./profile-address.entity.ts";

function toLikePattern(value: string): string {
  return `%${value}%`;
}

export class ProfileAddressRepository extends DrizzleRepository<typeof profileAddressEntity> {
  constructor(database: Database) {
    super(database, profileAddressEntity);
  }

  async HasAddress(addressId: string, transaction?: ITransaction): Promise<boolean> {
    const db = this.Db(transaction);
    const columns = { id: addressEntity.id };
    const idMatch = eq(addressEntity.id, addressId);
    const rows = await db.select(columns).from(addressEntity).where(idMatch).limit(1);
    return !!rows[0];
  }

  async Save(entity: ProfileAddressEntity, isUpdate: boolean, transaction?: ITransaction): Promise<ProfileAddressEntity> {
    if (isUpdate) {
      const db = this.Db(transaction);
      const idMatch = eq(profileAddressEntity.id, entity.id);
      await db.update(profileAddressEntity).set(entity).where(idMatch);
      return entity;
    }
    const inserted = await this.Create(entity, transaction);
    return inserted ?? entity;
  }

  SearchWhere(input: ProfileAddressSearchDto): SQL | undefined {
    const table = profileAddressEntity;
    const parts: SQL[] = [];
    if (input.profileId) {
      const pattern = toLikePattern(input.profileId);
      const match = ilike(table.profile_id, pattern);
      parts.push(match);
    }
    if (input.addressId) {
      const pattern = toLikePattern(input.addressId);
      const match = ilike(table.address_id, pattern);
      parts.push(match);
    }
    if (input.searchTerm) {
      const term = toLikePattern(input.searchTerm);
      const idMatch = ilike(table.id, term);
      const profileMatch = ilike(table.profile_id, term);
      const addressMatch = ilike(table.address_id, term);
      const match = or(idMatch, profileMatch, addressMatch);
      if (match) parts.push(match);
    }
    return parts.length ? and(...parts) : undefined;
  }

  async Search(
    input: ProfileAddressSearchDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: ProfileAddressEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = profileAddressEntity;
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
