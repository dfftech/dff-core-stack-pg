import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { EnquirySearchDto } from "./enquiry.dto.ts";
import { enquiryEntity, type EnquiryEntity } from "./enquiry.entity.ts";
import { EnquiryMapper } from "./enquiry.mapper.ts";

type EnquiryFilters = Record<string, string | boolean>;

function parseFilters(filters: string | undefined): EnquiryFilters | null {
  if (!filters) {
    return null;
  }
  try {
    return JSON.parse(filters) as EnquiryFilters;
  } catch {
    return null;
  }
}

export class EnquiryRepository extends DrizzleRepository<typeof enquiryEntity> {
  constructor(database: Database) {
    super(database, enquiryEntity);
  }

  async Save(entity: EnquiryEntity, isNew: boolean, transaction?: ITransaction): Promise<EnquiryEntity> {
    const db = this.Db(transaction);
    if (!isNew) {
      const idMatch = eq(enquiryEntity.id, entity.id);
      await db.update(enquiryEntity).set(entity).where(idMatch);
      return entity;
    }
    const [inserted] = await db.insert(enquiryEntity).values(entity).returning();
    return inserted ?? entity;
  }

  async FindLatestActive(type: string | undefined, transaction?: ITransaction): Promise<EnquiryEntity | undefined> {
    const db = this.Db(transaction);
    const table = enquiryEntity;
    const activeMatch = eq(table.active, true);
    const parts: SQL[] = [activeMatch];
    if (type) {
      const typeMatch = eq(table.type, type);
      parts.push(typeMatch);
    }
    const where = and(...parts);
    const orderBy = desc(table.updated_at);
    const rows = await db.select().from(table).where(where).orderBy(orderBy).limit(1);
    return rows[0];
  }

  SearchWhere(input: EnquirySearchDto): SQL | undefined {
    const table = enquiryEntity;
    const activeMatch = eq(table.active, true);
    const parts: SQL[] = [activeMatch];
    const filters = parseFilters(input.filters);
    if (filters?.type) {
      const typeMatch = eq(table.type, EnquiryMapper.NormalizeType(String(filters.type)));
      parts.push(typeMatch);
    }
    if (input.searchTerm) {
      const term = `%${input.searchTerm}%`;
      const nameMatch = ilike(table.name, term);
      const emailMatch = ilike(table.email, term);
      const phoneMatch = ilike(table.phone, term);
      const match = or(nameMatch, emailMatch, phoneMatch);
      if (match) {
        parts.push(match);
      }
    }
    return and(...parts);
  }

  async Search(
    input: EnquirySearchDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: EnquiryEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = enquiryEntity;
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
}
