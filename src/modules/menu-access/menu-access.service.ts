import { AppCodeByType } from "dff-util";
import { logger, session_user } from "shared-lib-pg";
import { isFullAccessRoleId } from "../../shared/app-roles.ts";
import type { MenuGroupService } from "../menu-group/menu-group.service.ts";
import type { MenuGroupsData } from "../menu-group/menu-group.types.ts";
import type { MenuLinkService, MenuLinkWithGroup } from "../menu-link/menu-link.service.ts";
import type { MenuLinksData } from "../menu-link/menu-link.types.ts";
import type { MenuRoleService } from "../menu-role/menu-role.service.ts";
import type { MenuRolesData } from "../menu-role/menu-role.types.ts";
import type {
  BulkCreateMenuAccessDto,
  CheckAccessDto,
  MenuAccessSaveDto,
  MenuAccessUpsertData,
  SearchMenuAccessDto,
} from "./menu-access.dto.ts";
import type { MenuAccessEntity } from "./menu-access.entity.ts";
import { MenuAccessMapper } from "./menu-access.mapper.ts";
import type { MenuAccessRepository } from "./menu-access.repository.ts";
import type { MenuAccessData } from "./menu-access.types.ts";

const appCodeByType = AppCodeByType as unknown as (name: string, type?: string | null) => string;

const EMPTY_ACTIONS = { read: false, create: false, update: false, delete: false };

export class MenuAccessService {
  private readonly repository: MenuAccessRepository;

  private readonly menuGroupService: MenuGroupService;

  private readonly menuLinkService: MenuLinkService;

  private readonly menuRoleService: MenuRoleService;

  constructor(
    repository: MenuAccessRepository,
    menuGroupService: MenuGroupService,
    menuLinkService: MenuLinkService,
    menuRoleService: MenuRoleService,
  ) {
    this.repository = repository;
    this.menuGroupService = menuGroupService;
    this.menuLinkService = menuLinkService;
    this.menuRoleService = menuRoleService;
  }

  AuditUpdate(entity: MenuAccessEntity, isNew: boolean): MenuAccessEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created };
  }

  async FindById(id: string): Promise<MenuAccessData | null> {
    const entity = await this.repository.FindById(id);
    return entity ? MenuAccessMapper.ToView(entity) : null;
  }

  async FindByRoleAndLink(menuRoleId: string, menuLinkId: string): Promise<MenuAccessData | null> {
    const entity = await this.repository.FindByRoleAndLink(menuRoleId, menuLinkId);
    return entity ? MenuAccessMapper.ToView(entity) : null;
  }

  async Query(dto: SearchMenuAccessDto): Promise<{ data: MenuAccessData[]; total: number }> {
    const limit = dto.limit || 10;
    const skip = ((dto.page || 1) - 1) * limit;
    const page = await this.repository.Query(dto, limit, skip);
    const data = MenuAccessMapper.ToViewList(page.rows);
    return { data, total: page.total };
  }

  async Upsert(data: MenuAccessUpsertData): Promise<MenuAccessData> {
    const found = await this.repository.FindById(data.id);
    const existing = found ?? null;
    const values = {
      ...(existing ?? {}),
      id: data.id,
      menu_role_id: data.menuRoleId,
      menu_link_id: data.menuLinkId,
      read: data.read,
      create: data.create,
      update: data.update,
      delete: data.delete,
      persona: data.persona ?? existing?.persona ?? null,
    } as MenuAccessEntity;
    const isNew = !existing;
    const audited = this.AuditUpdate(values, isNew);
    const entity = await this.repository.Save(audited, isNew);
    return MenuAccessMapper.ToView(entity);
  }

  locked(menuLink: { menuGroupId?: string; menuGroup?: unknown } | null): boolean {
    return Boolean(menuLink && menuLink.menuGroupId && menuLink.menuGroupId !== "ROOT" && !menuLink.menuGroup);
  }

  async SaveService(dto: MenuAccessSaveDto): Promise<MenuAccessData> {
    const log = logger();
    if (isFullAccessRoleId(dto.menuRoleId)) {
      throw new Error("RESERVED_ROLES_NOT_ALLOWED");
    }
    const id = dto.id || appCodeByType(dto.menuLinkId, dto.menuRoleId);
    const createLog = { menuRoleId: dto.menuRoleId, menuLinkId: dto.menuLinkId };
    log.info("Creating menu access", createLog);
    const existing = await this.FindById(id);
    if (existing && !dto.id) {
      throw new Error(`Menu access already exists with id ${id}`);
    }
    const data = {
      id,
      menuRoleId: dto.menuRoleId,
      menuLinkId: dto.menuLinkId,
      read: dto.read,
      create: dto.create,
      update: dto.update,
      delete: dto.delete,
      persona: dto.persona,
    };
    const saved = await this.Upsert(data);
    const savedLog = { id: saved.id };
    log.info("Menu access created", savedLog);
    return saved;
  }

  async AttachLinkAndRole(menuAccess: MenuAccessData) {
    const linkTask = this.menuLinkService.EntityByIdService(menuAccess.menuLinkId);
    const roleTask = this.menuRoleService.FindById(menuAccess.menuRoleId);
    const tasks = [linkTask, roleTask] as const;
    const [menuLink, menuRole] = await Promise.all(tasks);
    if (!menuLink || this.locked(menuLink)) {
      return { ...menuAccess, ...EMPTY_ACTIONS, menuLink: menuLink || null, menuRole };
    }
    return { ...menuAccess, menuLink, menuRole };
  }

  async EntityByIdService(id: string) {
    const log = logger();
    const idLog = { id };
    log.info("Getting menu access", idLog);
    const menuAccess = await this.FindById(id);
    if (!menuAccess) {
      log.warn("Menu access not found", idLog);
      return null;
    }
    return this.AttachLinkAndRole(menuAccess);
  }

  async BuildRoleLinkRow(
    link: MenuLinksData,
    roleId: string,
    role: MenuRolesData,
    accessMap: Map<string, MenuAccessData>,
  ) {
    const isRoot = !link.menuGroupId || link.menuGroupId === "ROOT";
    const menuGroup: MenuGroupsData | { id: string } | null = isRoot
      ? { id: "ROOT" }
      : await this.menuGroupService.FindById(link.menuGroupId);
    const existing = accessMap.get(link.id);
    const groupMissing = link.menuGroupId && link.menuGroupId !== "ROOT" && !menuGroup;
    const menuLink: MenuLinkWithGroup = { ...link, menuGroup };
    if (existing && !groupMissing) {
      return { ...existing, menuLink, menuRole: role };
    }
    return {
      id: existing?.id || appCodeByType(link.id, roleId),
      menuRoleId: roleId,
      menuLinkId: link.id,
      ...EMPTY_ACTIONS,
      persona: role.persona || "",
      menuLink,
      menuRole: role,
    };
  }

  async RoleRows(roleId: string, dto: SearchMenuAccessDto): Promise<unknown[]> {
    const role = await this.menuRoleService.FindById(roleId);
    if (!role) {
      return [];
    }
    const linkQuery = {
      active: true,
      persona: role.persona,
      page: 1,
      limit: 10000,
      orderBy: "priority",
      order: "ASC",
    };
    const accessQuery = {
      menuRoleId: roleId,
      menuLinkId: dto.menuLinkId,
      persona: dto.persona,
      page: 1,
      limit: 10000,
      orderBy: "updated_at",
      order: "DESC",
    };
    const linksTask = this.menuLinkService.Query(linkQuery);
    const accessTask = this.Query(accessQuery);
    const tasks = [linksTask, accessTask] as const;
    const [links, existingAccess] = await Promise.all(tasks);
    const accessMap = new Map<string, MenuAccessData>();
    for (const row of existingAccess.data) {
      accessMap.set(row.menuLinkId, row);
    }
    const rowTasks: Promise<unknown>[] = [];
    for (const link of links.data) {
      const rowTask = this.BuildRoleLinkRow(link, roleId, role, accessMap);
      rowTasks.push(rowTask);
    }
    return Promise.all(rowTasks);
  }

  async SearchService(dto: SearchMenuAccessDto): Promise<{ data: unknown[]; total: number }> {
    const log = logger();
    const searchLog = { menuRoleId: dto.menuRoleId, menuLinkId: dto.menuLinkId };
    log.info("Searching menu access", searchLog);
    const roleIds = dto.menuRoleId ? (Array.isArray(dto.menuRoleId) ? dto.menuRoleId : [dto.menuRoleId]) : null;

    if (roleIds && roleIds.length > 0) {
      const allData: unknown[] = [];
      for (const roleId of roleIds) {
        const roleData = await this.RoleRows(roleId, dto);
        allData.push(...roleData);
      }
      return { data: allData, total: allData.length };
    }

    const { data: accessList, total } = await this.Query(dto);
    const tasks: Promise<unknown>[] = [];
    for (const access of accessList) {
      const task = this.AttachLinkAndRole(access);
      tasks.push(task);
    }
    const data = await Promise.all(tasks);
    return { data, total };
  }

  async BulkCreateMenuAccessService(dto: BulkCreateMenuAccessDto): Promise<MenuAccessData[]> {
    const log = logger();
    if (isFullAccessRoleId(dto.menuRoleId)) {
      throw new Error("RESERVED_ROLE_ID");
    }
    const role = await this.menuRoleService.FindById(dto.menuRoleId);
    const bulkLog = { menuRoleId: dto.menuRoleId, count: dto.menuLinks.length };
    log.info("Bulk creating menu access", bulkLog);
    const saved: MenuAccessData[] = [];
    for (const menuLink of dto.menuLinks) {
      const existing = await this.FindByRoleAndLink(dto.menuRoleId, menuLink.menuLinkId);
      const data = {
        id: existing?.id || appCodeByType(menuLink.menuLinkId, dto.menuRoleId),
        menuRoleId: dto.menuRoleId,
        menuLinkId: menuLink.menuLinkId,
        read: menuLink.read,
        create: menuLink.create,
        update: menuLink.update,
        delete: menuLink.delete,
        persona: role?.persona || "",
      };
      const row = await this.Upsert(data);
      saved.push(row);
    }
    const createdLog = { count: saved.length };
    log.info("Bulk menu access created", createdLog);
    return saved;
  }

  async CheckAccessService(dto: CheckAccessDto): Promise<{ hasAccess: boolean }> {
    const log = logger();
    const checkLog = { menuRoleIds: dto.menuRoleIds, menuLinkId: dto.menuLinkId, action: dto.action };
    log.info("Checking access", checkLog);
    if (!dto.menuRoleIds.length) {
      return { hasAccess: false };
    }
    const hasAccess = await this.repository.HasAccess(dto.menuRoleIds, dto.menuLinkId, dto.action);
    return { hasAccess };
  }

  async DeleteService(id: string): Promise<boolean> {
    const log = logger();
    const idLog = { id };
    log.info("Deleting menu access", idLog);
    const deleted = await this.repository.Delete(id);
    if (deleted) {
      log.info("Menu access deleted successfully", idLog);
    } else {
      log.warn("Menu access not found for deletion", idLog);
    }
    return deleted;
  }
}
