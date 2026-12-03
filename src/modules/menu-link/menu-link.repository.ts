import { and, asc, count, desc, eq, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { SearchMenuLinksDto } from "./menu-link.dto.ts";
import { menuLinkEntity, type MenuLinkEntity } from "./menu-link.entity.ts";

export class MenuLinkRepository extends DrizzleRepository<typeof menuLinkEntity> {
  constructor(database: Database) {
    super(database, menuLinkEntity);
  }

  Where(dto: SearchMenuLinksDto): SQL | undefined {
    const table = menuLinkEntity;
    const parts: SQL[] = [];
    if (dto.searchTerm) {
      const term = `%${dto.searchTerm}%`;
      const nameMatch = ilike(table.name, term);
      const hrefMatch = ilike(table.href, term);
      const langMatch = sql`${table.name_lang}->>'en-US' ILIKE ${term}`;
      const match = or(nameMatch, hrefMatch, langMatch);
      if (match) {
        parts.push(match);
      }
    }
    if (dto.menuGroupId !== undefined) {
      if (dto.menuGroupId === null || dto.menuGroupId === "ROOT" || dto.menuGroupId === "") {
        const nullGroup = isNull(table.menu_group_id);
        const emptyGroup = eq(table.menu_group_id, "");
        const rootGroup = eq(table.menu_group_id, "ROOT");
        const root = or(nullGroup, emptyGroup, rootGroup);
        if (root) {
          parts.push(root);
        }
      } else {
        const groupMatch = eq(table.menu_group_id, dto.menuGroupId);
        parts.push(groupMatch);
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

  OrderBy(dto: SearchMenuLinksDto): SQL {
    const table = menuLinkEntity;
    const col = dto.orderBy === "name" ? table.name : dto.orderBy === "updated_at" ? table.updated_at : table.priority;
    const order = dto.order?.toUpperCase();
    return order === "ASC" ? asc(col) : desc(col);
  }

  async Query(
    dto: SearchMenuLinksDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: MenuLinkEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = menuLinkEntity;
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

  async Save(entity: MenuLinkEntity, isNew: boolean, transaction?: ITransaction): Promise<MenuLinkEntity> {
    const db = this.Db(transaction);
    if (!isNew) {
      const idMatch = eq(menuLinkEntity.id, entity.id);
      await db.update(menuLinkEntity).set(entity).where(idMatch);
      return entity;
    }
    const [inserted] = await db.insert(menuLinkEntity).values(entity).returning();
    return inserted ?? entity;
  }

  async Delete(id: string, transaction?: ITransaction): Promise<boolean> {
    const db = this.Db(transaction);
    const idMatch = eq(menuLinkEntity.id, id);
    const result = await db.delete(menuLinkEntity).where(idMatch);
    return (result.rowCount ?? 0) > 0;
  }
}
