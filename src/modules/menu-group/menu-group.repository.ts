import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { SearchMenuGroupsDto } from "./menu-group.dto.ts";
import { menuGroupEntity, type MenuGroupEntity } from "./menu-group.entity.ts";

export class MenuGroupRepository extends DrizzleRepository<typeof menuGroupEntity> {
  constructor(database: Database) {
    super(database, menuGroupEntity);
  }

  Where(dto: SearchMenuGroupsDto): SQL | undefined {
    const table = menuGroupEntity;
    const parts: SQL[] = [];
    if (dto.searchTerm) {
      const term = `%${dto.searchTerm}%`;
      const nameMatch = ilike(table.name, term);
      const langMatch = sql`${table.name_lang}->>'en-US' ILIKE ${term}`;
      const match = or(nameMatch, langMatch);
      if (match) {
        parts.push(match);
      }
    }
    if (dto.persona !== undefined) {
      const personaMatch = eq(table.persona, dto.persona);
      parts.push(personaMatch);
    }
    if (dto.active !== undefined) {
      const activeMatch = eq(table.active, dto.active);
      parts.push(activeMatch);
    }
    return parts.length ? and(...parts) : undefined;
  }

  OrderBy(dto: SearchMenuGroupsDto): SQL {
    const table = menuGroupEntity;
    const col = dto.orderBy === "name" ? table.name : dto.orderBy === "updated_at" ? table.updated_at : table.priority;
    const order = dto.order?.toUpperCase();
    return order === "ASC" ? asc(col) : desc(col);
  }

  async Query(
    dto: SearchMenuGroupsDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: MenuGroupEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = menuGroupEntity;
    const where = this.Where(dto);
    const order = this.OrderBy(dto);
    const total = count();
    const totalSelect = { value: total };
    const rowsQuery = db.select().from(table).where(where).orderBy(order).limit(limit).offset(skip);
    const totalQuery = db.select(totalSelect).from(table).where(where);
    const queries = [rowsQuery, totalQuery] as const;
    const [rows, totalRow] = await Promise.all(queries);
    const totalValue = totalRow[0]?.value ?? 0;
    return { rows, total: Number(totalValue) };
  }

  async Save(entity: MenuGroupEntity, isNew: boolean, transaction?: ITransaction): Promise<MenuGroupEntity> {
    const db = this.Db(transaction);
    if (!isNew) {
      const idMatch = eq(menuGroupEntity.id, entity.id);
      await db.update(menuGroupEntity).set(entity).where(idMatch);
      return entity;
    }
    const [inserted] = await db.insert(menuGroupEntity).values(entity).returning();
    return inserted ?? entity;
  }

  async Delete(id: string, transaction?: ITransaction): Promise<boolean> {
    const db = this.Db(transaction);
    const idMatch = eq(menuGroupEntity.id, id);
    const result = await db.delete(menuGroupEntity).where(idMatch);
    return (result.rowCount ?? 0) > 0;
  }
}
