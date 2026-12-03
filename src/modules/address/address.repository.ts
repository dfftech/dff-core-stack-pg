import { and, count, ilike, or, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { AddressSearchDto } from "./address.dto.ts";
import { addressEntity, type AddressEntity } from "./address.entity.ts";

function toLikePattern(value: string): string {
  return `%${value}%`;
}

export class AddressRepository extends DrizzleRepository<typeof addressEntity> {
  constructor(database: Database) {
    super(database, addressEntity);
  }

  async Save(entity: AddressEntity, isNew: boolean, transaction?: ITransaction): Promise<AddressEntity> {
    if (!isNew) {
      const db = this.Db(transaction);
      const idMatch = sql`${addressEntity.id} = ${entity.id}`;
      await db.update(addressEntity).set(entity).where(idMatch);
      return entity;
    }
    const inserted = await this.Create(entity, transaction);
    return inserted ?? entity;
  }

  SearchWhere(input: AddressSearchDto): SQL | undefined {
    const table = addressEntity;
    const parts: SQL[] = [];
    if (input.type) {
      const pattern = toLikePattern(input.type);
      const match = ilike(table.type, pattern);
      parts.push(match);
    }
    if (input.zipCode) {
      const pattern = toLikePattern(input.zipCode);
      const match = ilike(table.zipcode, pattern);
      parts.push(match);
    }
    if (input.area) {
      const pattern = toLikePattern(input.area);
      const match = ilike(table.area, pattern);
      parts.push(match);
    }
    if (input.city) {
      const pattern = toLikePattern(input.city);
      const match = ilike(table.city, pattern);
      parts.push(match);
    }
    if (input.state) {
      const pattern = toLikePattern(input.state);
      const match = ilike(table.state, pattern);
      parts.push(match);
    }
    if (input.country) {
      const pattern = toLikePattern(input.country);
      const match = ilike(table.country, pattern);
      parts.push(match);
    }
    if (input.searchTerm) {
      const term = toLikePattern(input.searchTerm);
      const addressMatch = ilike(table.address, term);
      const areaMatch = ilike(table.area, term);
      const cityMatch = ilike(table.city, term);
      const stateMatch = ilike(table.state, term);
      const countryMatch = ilike(table.country, term);
      const zipcodeMatch = ilike(table.zipcode, term);
      const typeMatch = ilike(table.type, term);
      const match = or(addressMatch, areaMatch, cityMatch, stateMatch, countryMatch, zipcodeMatch, typeMatch);
      if (match) {
        parts.push(match);
      }
    }
    return parts.length ? and(...parts) : undefined;
  }

  async Search(
    input: AddressSearchDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: AddressEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = addressEntity;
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
