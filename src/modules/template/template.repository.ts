import { and, asc, count, desc, eq, ilike, inArray, or, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import { QueryCond, getColumnForTable, toWhereCond } from "../../shared/app-cond.ts";
import type { TemplateSearchRequest } from "./template.dto.ts";
import { templateEntity, type TemplateEntity } from "./template.entity.ts";

export class TemplateRepository extends DrizzleRepository<typeof templateEntity> {
  constructor(database: Database) {
    super(database, templateEntity);
  }

  async FindByIds(ids: string[], transaction?: ITransaction): Promise<TemplateEntity[]> {
    const db = this.Db(transaction);
    const table = templateEntity;
    const idMatch = inArray(table.id, ids);
    return db.select().from(table).where(idMatch).limit(10);
  }

  async FindActiveByNameLang(name: string, lang: string, transaction?: ITransaction): Promise<TemplateEntity | undefined> {
    const db = this.Db(transaction);
    const table = templateEntity;
    const nameMatch = eq(table.name, name);
    const langMatch = eq(table.lang, lang);
    const activeMatch = eq(table.active, true);
    const where = and(nameMatch, langMatch, activeMatch);
    const rows = await db.select().from(table).where(where).limit(1);
    return rows[0];
  }

  async ExistsById(id: string, transaction?: ITransaction): Promise<boolean> {
    const db = this.Db(transaction);
    const table = templateEntity;
    const idMatch = eq(table.id, id);
    const columns = { id: table.id };
    const rows = await db.select(columns).from(table).where(idMatch).limit(1);
    return Boolean(rows[0]);
  }

  async Insert(entity: TemplateEntity, transaction?: ITransaction): Promise<void> {
    const db = this.Db(transaction);
    await db.insert(templateEntity).values(entity);
  }

  async UpdateEditable(entity: TemplateEntity, transaction?: ITransaction): Promise<void> {
    const db = this.Db(transaction);
    const table = templateEntity;
    const idMatch = eq(table.id, entity.id);
    const values = {
      name: entity.name,
      lang: entity.lang,
      channel: entity.channel,
      subject: entity.subject,
      content: entity.content,
      active: entity.active,
      updatedOn: entity.updatedOn,
      updatedBy: entity.updatedBy,
    };
    await db.update(table).set(values).where(idMatch);
  }

  SearchWhere(input: TemplateSearchRequest): SQL | undefined {
    const table = templateEntity;
    const conds: SQL[] = [];
    if (input.active !== undefined) {
      const activeMatch = eq(table.active, input.active);
      conds.push(activeMatch);
    }
    if (input.lang) {
      const lang = String(input.lang);
      const langMatch = eq(table.lang, lang);
      conds.push(langMatch);
    }
    if (input.searchTerm) {
      const term = `%${input.searchTerm}%`;
      const nameMatch = ilike(table.name, term);
      const idMatch = ilike(table.id, term);
      const nameOrId = or(nameMatch, idMatch);
      if (nameOrId) conds.push(nameOrId);
    }
    if (input.filters) {
      const items = QueryCond(input.filters);
      const getColumn = getColumnForTable(table as unknown as Record<string, unknown>);
      const fromFilters = toWhereCond(items, getColumn);
      if (fromFilters) conds.push(fromFilters);
    }
    return conds.length === 0 ? undefined : conds.length === 1 ? conds[0] : and(...conds);
  }

  async Search(
    input: TemplateSearchRequest,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: TemplateEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = templateEntity;
    const whereClause = this.SearchWhere(input);
    const orderCol = input.orderBy === "name" ? table.name : table.updatedOn;
    const orderText = String(input.order || "DESC");
    const isAsc = orderText.toUpperCase() === "ASC";
    const orderBy = isAsc ? asc(orderCol) : desc(orderCol);
    const rows = await db.select().from(table).where(whereClause).orderBy(orderBy).limit(limit).offset(skip);
    const totalSelect = { n: count() };
    const [totalRow] = await db.select(totalSelect).from(table).where(whereClause);
    return { rows, total: Number(totalRow?.n ?? 0) };
  }
}
