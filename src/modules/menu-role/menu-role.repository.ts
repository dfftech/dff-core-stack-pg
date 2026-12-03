import { and, asc, count, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { SearchMenuRolesDto } from "./menu-role.dto.ts";
import { menuRoleEntity, type MenuRoleEntity } from "./menu-role.entity.ts";

export class MenuRoleRepository extends DrizzleRepository<typeof menuRoleEntity> {
  constructor(database: Database) {
    super(database, menuRoleEntity);
  }

  Where(dto: SearchMenuRolesDto): SQL | undefined {
    const table = menuRoleEntity;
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

  OrderBy(dto: SearchMenuRolesDto): SQL {
    const table = menuRoleEntity;
    const col = dto.orderBy === "name" ? table.name : table.updated_at;
    const order = dto.order?.toUpperCase();
    return order === "ASC" ? asc(col) : desc(col);
  }

  async Query(
    dto: SearchMenuRolesDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: MenuRoleEntity[]; total: number }> {
    const db = this.Db(transaction);
    const table = menuRoleEntity;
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

  async Save(entity: MenuRoleEntity, isNew: boolean, transaction?: ITransaction): Promise<MenuRoleEntity> {
    const db = this.Db(transaction);
    if (!isNew) {
      const idMatch = eq(menuRoleEntity.id, entity.id);
      await db.update(menuRoleEntity).set(entity).where(idMatch);
      return entity;
    }
    const [inserted] = await db.insert(menuRoleEntity).values(entity).returning();
    return inserted ?? entity;
  }

  async Delete(id: string, transaction?: ITransaction): Promise<boolean> {
    const db = this.Db(transaction);
    const idMatch = eq(menuRoleEntity.id, id);
    const result = await db.delete(menuRoleEntity).where(idMatch);
    return (result.rowCount ?? 0) > 0;
  }
}
