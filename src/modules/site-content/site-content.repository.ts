import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { SiteContentSearchDto } from "./site-content.dto.ts";
import { siteContentEntity, type SiteContentEntity } from "./site-content.entity.ts";

export class SiteContentRepository extends DrizzleRepository<typeof siteContentEntity> {
  constructor(database: Database) {
    super(database, siteContentEntity);
  }

  async Save(entity: SiteContentEntity, isNew: boolean, transaction?: ITransaction): Promise<SiteContentEntity> {
    const db = this.Db(transaction);
    if (!isNew) {
      const idMatch = eq(siteContentEntity.id, entity.id);
      await db.update(siteContentEntity).set(entity).where(idMatch);
      return entity;
    }
    const [inserted] = await db.insert(siteContentEntity).values(entity).returning();
    return inserted ?? entity;
  }

  async FindActiveByTypeLang(type: string, lang: string, transaction?: ITransaction): Promise<SiteContentEntity[]> {
    const db = this.Db(transaction);
    const table = siteContentEntity;
    const activeMatch = eq(table.active, true);
    const typeMatch = eq(table.type, type);
    const langMatch = eq(table.lang, lang);
    const where = and(activeMatch, typeMatch, langMatch);
    return db.select().from(table).where(where);
  }

  SearchWhere(input: SiteContentSearchDto): SQL | undefined {
    const table = siteContentEntity;
    const activeMatch = eq(table.active, true);
    const parts: SQL[] = [activeMatch];
    const langText = String(input.lang ?? "");
    const lang = langText.trim();
    if (lang) {
      const langMatch = eq(table.lang, lang);
      parts.push(langMatch);
    }
    if (input.searchTerm) {
      const term = `%${input.searchTerm}%`;
      const typeMatch = ilike(table.type, term);
      const versionMatch = ilike(table.version, term);
      const langLike = ilike(table.lang, term);
      const match = or(typeMatch, versionMatch, langLike);
      if (match) {
        parts.push(match);
      }
    }
    return and(...parts);
  }

  async Search(
    input: SiteContentSearchDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: SiteContentEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = siteContentEntity;
    const where = this.SearchWhere(input);
    const priorityOrder = desc(table.priority);
    const updatedOrder = desc(table.updated_at);
    const total = count();
    const totalSelect = { value: total };
    const rowsQuery = db.select().from(table).where(where).orderBy(priorityOrder, updatedOrder).limit(limit).offset(skip);
    const totalQuery = db.select(totalSelect).from(table).where(where);
    const queries = [rowsQuery, totalQuery] as const;
    const [rows, totalRow] = await Promise.all(queries);
    const totalValue = totalRow[0]?.value ?? 0;
    return { rows, total: Number(totalValue) };
  }
}
