import { and, eq, inArray } from "drizzle-orm";
import type { Database, ITransaction } from "shared-lib-pg";
import { menuAccessEntity, type MenuAccessEntity } from "../menu-access/menu-access.entity.ts";
import { menuGroupEntity, type MenuGroupEntity } from "../menu-group/menu-group.entity.ts";
import { menuLinkEntity, type MenuLinkEntity } from "../menu-link/menu-link.entity.ts";

export class AuthorizationRepository {
  private readonly database: Database;

  constructor(database: Database) {
    this.database = database;
  }

  async ActiveGroups(persona: string, transaction?: ITransaction): Promise<MenuGroupEntity[]> {
    const db = this.database.executor(transaction);
    const activeMatch = eq(menuGroupEntity.active, true);
    const personaMatch = eq(menuGroupEntity.persona, persona);
    const where = and(activeMatch, personaMatch);
    return db.select().from(menuGroupEntity).where(where);
  }

  async ActiveLinks(persona: string, transaction?: ITransaction): Promise<MenuLinkEntity[]> {
    const db = this.database.executor(transaction);
    const activeMatch = eq(menuLinkEntity.active, true);
    const personaMatch = eq(menuLinkEntity.persona, persona);
    const where = and(activeMatch, personaMatch);
    return db.select().from(menuLinkEntity).where(where);
  }

  async AccessRows(roles: string[], transaction?: ITransaction): Promise<MenuAccessEntity[]> {
    const db = this.database.executor(transaction);
    const roleMatch = inArray(menuAccessEntity.menu_role_id, roles);
    return db.select().from(menuAccessEntity).where(roleMatch);
  }
}
