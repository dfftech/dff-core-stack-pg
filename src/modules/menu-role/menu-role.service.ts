import { AppCodeByType } from "dff-util";
import { logger, session_user } from "shared-lib-pg";
import { isFullAccessRoleId } from "../../shared/app-roles.ts";
import type { BulkMenuLinkAccess } from "../menu-access/menu-access.dto.ts";
import type { MenuAccessService } from "../menu-access/menu-access.service.ts";
import type { MenuLinkService } from "../menu-link/menu-link.service.ts";
import type { MenuRoleSaveDto, MenuRoleUpsertData, SearchMenuRolesDto } from "./menu-role.dto.ts";
import type { MenuRoleEntity } from "./menu-role.entity.ts";
import { MenuRoleMapper } from "./menu-role.mapper.ts";
import type { MenuRoleRepository } from "./menu-role.repository.ts";
import type { MenuRolesData } from "./menu-role.types.ts";

const appCodeByType = AppCodeByType as unknown as (name: string, type?: string | null) => string;

export class MenuRoleService {
  private readonly repository: MenuRoleRepository;

  private readonly menuLinkService: MenuLinkService;

  private menuAccessService: MenuAccessService | undefined;

  constructor(repository: MenuRoleRepository, menuLinkService: MenuLinkService) {
    this.repository = repository;
    this.menuLinkService = menuLinkService;
    this.menuAccessService = undefined;
  }

  BindMenuAccessService(menuAccessService: MenuAccessService): void {
    this.menuAccessService = menuAccessService;
  }

  MenuAccess(): MenuAccessService {
    if (!this.menuAccessService) {
      throw new Error("MENU_ACCESS_SERVICE_NOT_BOUND");
    }
    return this.menuAccessService;
  }

  AuditUpdate(entity: MenuRoleEntity, isNew: boolean): MenuRoleEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created };
  }

  async FindById(id: string): Promise<MenuRolesData | null> {
    const entity = await this.repository.FindById(id);
    return entity ? MenuRoleMapper.ToView(entity) : null;
  }

  async Query(dto: SearchMenuRolesDto): Promise<{ data: MenuRolesData[]; total: number }> {
    const limit = dto.limit || 10;
    const skip = ((dto.page || 1) - 1) * limit;
    const page = await this.repository.Query(dto, limit, skip);
    const data = MenuRoleMapper.ToViewList(page.rows);
    return { data, total: page.total };
  }

  async Upsert(data: MenuRoleUpsertData): Promise<MenuRolesData> {
    const found = await this.repository.FindById(data.id);
    const existing = found ?? null;
    const values = {
      ...(existing ?? {}),
      id: data.id,
      name: data.name,
      name_lang: data.nameLang,
      persona: data.persona,
      active: data.active,
    } as MenuRoleEntity;
    const isNew = !existing;
    const audited = this.AuditUpdate(values, isNew);
    const entity = await this.repository.Save(audited, isNew);
    return MenuRoleMapper.ToView(entity);
  }

  async CreateDefaultAccess(saved: MenuRolesData, persona: string): Promise<void> {
    const log = logger();
    try {
      const linkQuery = {
        active: true,
        orderBy: "priority",
        order: "ASC",
        persona,
        page: 1,
        limit: 10000,
      };
      const linkPage = await this.menuLinkService.Query(linkQuery);
      const links = linkPage.data;
      if (links.length > 0) {
        const menuLinks: BulkMenuLinkAccess[] = [];
        for (const link of links) {
          const menuLink = {
            menuLinkId: link.id,
            read: false,
            create: false,
            update: false,
            delete: false,
          };
          menuLinks.push(menuLink);
        }
        const bulk = { menuRoleId: saved.id, menuLinks };
        await this.MenuAccess().BulkCreateMenuAccessService(bulk);
        const createdLog = { roleId: saved.id, count: links.length };
        log.info("Default access entries created for new role", createdLog);
      }
    } catch (error) {
      const errorLog = { roleId: saved.id, error };
      log.error("Failed creating default access for new role", errorLog);
    }
  }

  async SaveService(dto: MenuRoleSaveDto): Promise<MenuRolesData> {
    const log = logger();
    const id = dto.id || appCodeByType(dto.nameLang?.["en-US"] || dto.name || "menu_role", dto.persona);
    if (isFullAccessRoleId(id)) {
      throw new Error("RESERVED_ROLES_NOT_ALLOWED");
    }
    const createLog = { name: dto.nameLang?.["en-US"] };
    log.info("Creating menu role", createLog);
    const existing = await this.FindById(id);
    if (existing && !dto.id) {
      throw new Error(`Menu role already exists with id ${id}`);
    }
    const data = {
      id,
      name: dto.name || dto.nameLang?.["en-US"] || "",
      nameLang: dto.nameLang,
      persona: dto.persona,
      active: dto.active !== undefined ? dto.active : true,
    };
    const saved = await this.Upsert(data);
    const savedLog = { id: saved.id };
    log.info("Menu role created", savedLog);
    if (existing) {
      return saved;
    }
    await this.CreateDefaultAccess(saved, dto.persona);
    return saved;
  }

  async EntityByIdService(id: string): Promise<MenuRolesData | null> {
    const log = logger();
    const idLog = { id };
    log.info("Getting menu role", idLog);
    const menuRole = await this.FindById(id);
    if (!menuRole) {
      log.warn("Menu role not found", idLog);
    }
    return menuRole;
  }

  async SearchService(dto: SearchMenuRolesDto) {
    const log = logger();
    const searchLog = { searchTerm: dto.searchTerm };
    log.info("Searching menu roles", searchLog);
    return this.Query(dto);
  }

  async DeleteService(id: string): Promise<boolean> {
    const log = logger();
    const idLog = { id };
    log.info("Deleting menu role", idLog);
    const deleted = await this.repository.Delete(id);
    if (deleted) {
      log.info("Menu role deleted successfully", idLog);
    } else {
      log.warn("Menu role not found for deletion", idLog);
    }
    return deleted;
  }
}
