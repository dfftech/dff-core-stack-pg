import { and, asc, count, desc, eq, inArray, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { MenuAccessAction, SearchMenuAccessDto } from "./menu-access.dto.ts";
import { menuAccessEntity, type MenuAccessEntity } from "./menu-access.entity.ts";

export class MenuAccessRepository extends DrizzleRepository<typeof menuAccessEntity> {
  constructor(database: Database) {
    super(database, menuAccessEntity);
  }

  async FindByRoleAndLink(
    menuRoleId: string,
    menuLinkId: string,
    transaction?: ITransaction,
  ): Promise<MenuAccessEntity | undefined> {
    const db = this.Db(transaction);
    const roleMatch = eq(menuAccessEntity.menu_role_id, menuRoleId);
    const linkMatch = eq(menuAccessEntity.menu_link_id, menuLinkId);
    const where = and(roleMatch, linkMatch);
    const rows = await db.select().from(menuAccessEntity).where(where).limit(1);
    return rows[0];
  }

  Where(dto: SearchMenuAccessDto): SQL | undefined {
    const table = menuAccessEntity;
    const parts: SQL[] = [];
    if (dto.menuRoleId) {
      const ids = Array.isArray(dto.menuRoleId) ? dto.menuRoleId : [dto.menuRoleId];
      if (ids.length) {
        const roleMatch = inArray(table.menu_role_id, ids);
        parts.push(roleMatch);
      }
    }
    if (dto.menuLinkId) {
      const linkMatch = eq(table.menu_link_id, dto.menuLinkId);
      parts.push(linkMatch);
    }
    if (dto.persona !== undefined) {
      const personaMatch = eq(table.persona, dto.persona);
      parts.push(personaMatch);
    }
    return parts.length ? and(...parts) : undefined;
  }

  async Query(
    dto: SearchMenuAccessDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: MenuAccessEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = menuAccessEntity;
    const where = this.Where(dto);
    const isAsc = dto.order?.toUpperCase() === "ASC";
    const order = isAsc ? asc(table.updated_at) : desc(table.updated_at);
    const total = count();
    const totalSelect = { value: total };
    const rowsQuery = db.select().from(table).where(where).orderBy(order).limit(limit).offset(skip);
    const totalQuery = db.select(totalSelect).from(table).where(where);
    const queries = [rowsQuery, totalQuery] as const;
    const [rows, totalRow] = await Promise.all(queries);
    const totalValue = totalRow[0]?.value ?? 0;
    return { rows, total: Number(totalValue) };
  }

  async HasAccess(
    menuRoleIds: string[],
    menuLinkId: string,
    action: MenuAccessAction,
    transaction?: ITransaction,
  ): Promise<boolean> {
    const db = this.Db(transaction);
    const columns = {
      read: menuAccessEntity.read,
      create: menuAccessEntity.create,
      update: menuAccessEntity.update,
      delete: menuAccessEntity.delete,
    };
    const column = columns[action];
    const roleMatch = inArray(menuAccessEntity.menu_role_id, menuRoleIds);
    const linkMatch = eq(menuAccessEntity.menu_link_id, menuLinkId);
    const actionMatch = eq(column, true);
    const where = and(roleMatch, linkMatch, actionMatch);
    const idSelect = { id: menuAccessEntity.id };
    const rows = await db.select(idSelect).from(menuAccessEntity).where(where).limit(1);
    return rows.length > 0;
  }

  async Save(entity: MenuAccessEntity, isNew: boolean, transaction?: ITransaction): Promise<MenuAccessEntity> {
    const db = this.Db(transaction);
    if (!isNew) {
      const idMatch = eq(menuAccessEntity.id, entity.id);
      await db.update(menuAccessEntity).set(entity).where(idMatch);
      return entity;
    }
    const [inserted] = await db.insert(menuAccessEntity).values(entity).returning();
    return inserted ?? entity;
  }

  async Delete(id: string, transaction?: ITransaction): Promise<boolean> {
    const db = this.Db(transaction);
    const idMatch = eq(menuAccessEntity.id, id);
    const result = await db.delete(menuAccessEntity).where(idMatch);
    return (result.rowCount ?? 0) > 0;
  }
}
