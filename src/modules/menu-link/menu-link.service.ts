import { AppCodeByType } from "dff-util";
import { logger, session_user } from "shared-lib-pg";
import type { MenuGroupService } from "../menu-group/menu-group.service.ts";
import type { MenuGroupsData } from "../menu-group/menu-group.types.ts";
import type { MenuLinkSaveDto, MenuLinkUpsertData, SearchMenuLinksDto } from "./menu-link.dto.ts";
import type { MenuLinkEntity } from "./menu-link.entity.ts";
import { MenuLinkMapper } from "./menu-link.mapper.ts";
import type { MenuLinkRepository } from "./menu-link.repository.ts";
import type { MenuLinksData } from "./menu-link.types.ts";

const appCodeByType = AppCodeByType as unknown as (name: string, type?: string | null) => string;

export type MenuLinkWithGroup = MenuLinksData & { menuGroup: MenuGroupsData | { id: string } | null };

export class MenuLinkService {
  private readonly repository: MenuLinkRepository;

  private menuGroupService: MenuGroupService | undefined;

  constructor(repository: MenuLinkRepository) {
    this.repository = repository;
    this.menuGroupService = undefined;
  }

  BindMenuGroupService(menuGroupService: MenuGroupService): void {
    this.menuGroupService = menuGroupService;
  }

  MenuGroups(): MenuGroupService {
    if (!this.menuGroupService) {
      throw new Error("MENU_GROUP_SERVICE_NOT_BOUND");
    }
    return this.menuGroupService;
  }

  AuditUpdate(entity: MenuLinkEntity, isNew: boolean): MenuLinkEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created };
  }

  async FindById(id: string): Promise<MenuLinksData | null> {
    const entity = await this.repository.FindById(id);
    return entity ? MenuLinkMapper.ToView(entity) : null;
  }

  async Query(dto: SearchMenuLinksDto): Promise<{ data: MenuLinksData[]; total: number }> {
    const limit = dto.limit || 10;
    const skip = ((dto.page || 1) - 1) * limit;
    const page = await this.repository.Query(dto, limit, skip);
    const data = MenuLinkMapper.ToViewList(page.rows);
    return { data, total: page.total };
  }

  async Upsert(data: MenuLinkUpsertData): Promise<MenuLinksData> {
    const found = await this.repository.FindById(data.id);
    const existing = found ?? null;
    const values = {
      ...(existing ?? {}),
      id: data.id,
      active: data.active,
      href: data.href,
      icon: data.icon,
      menu_group_id: data.menuGroupId,
      name: data.name,
      name_lang: data.nameLang,
      priority: data.priority,
      persona: data.persona ?? existing?.persona ?? null,
    } as MenuLinkEntity;
    const isNew = !existing;
    const audited = this.AuditUpdate(values, isNew);
    const entity = await this.repository.Save(audited, isNew);
    return MenuLinkMapper.ToView(entity);
  }

  async SaveService(dto: MenuLinkSaveDto): Promise<MenuLinksData> {
    const log = logger();
    const id = dto.id || appCodeByType(dto.name as string, dto.persona as string);
    const createLog = { name: dto.nameLang?.["en-US"] };
    log.info("Creating menu link", createLog);
    const existing = await this.FindById(id);
    if (existing && !dto.id) {
      throw new Error(`Menu link already exists with id ${id}`);
    }
    const data = {
      id,
      active: dto.active !== undefined ? dto.active : true,
      href: dto.href,
      icon: dto.icon,
      menuGroupId: dto.menuGroupId || "ROOT",
      name: dto.name || dto.nameLang?.["en-US"] || "",
      nameLang: dto.nameLang,
      priority: dto.priority,
      persona: dto.persona,
    };
    const saved = await this.Upsert(data);
    const savedLog = { id: saved.id };
    log.info("Menu link created", savedLog);
    return saved;
  }

  async attachGroup(link: MenuLinksData): Promise<MenuLinkWithGroup> {
    const isRoot = !link.menuGroupId || link.menuGroupId === "ROOT";
    const menuGroup = isRoot ? { id: "ROOT" } : await this.MenuGroups().FindById(link.menuGroupId);
    return { ...link, menuGroup };
  }

  async EntityByIdService(id: string): Promise<MenuLinkWithGroup | null> {
    const log = logger();
    const getLog = { menuLinkId: id };
    log.info("Getting menu link", getLog);
    const menuLink = await this.FindById(id);
    if (!menuLink) {
      const notFoundLog = { id };
      log.warn("Menu link not found", notFoundLog);
      return null;
    }
    return this.attachGroup(menuLink);
  }

  async SearchService(dto: SearchMenuLinksDto) {
    const log = logger();
    const searchLog = { searchTerm: dto.searchTerm };
    log.info("Searching menu links", searchLog);
    const { data, total } = await this.Query(dto);
    const tasks: Promise<MenuLinkWithGroup>[] = [];
    for (const link of data) {
      const task = this.attachGroup(link);
      tasks.push(task);
    }
    const dataWithGroup = await Promise.all(tasks);
    return { data: dataWithGroup, total };
  }

  async DeleteService(id: string): Promise<boolean> {
    const log = logger();
    const idLog = { id };
    log.info("Deleting menu link", idLog);
    const existing = await this.FindById(id);
    if (!existing) {
      log.warn("Menu link not found for deletion", idLog);
      return false;
    }
    const deleted = await this.repository.Delete(id);
    if (deleted) {
      log.info("Menu link deleted successfully", idLog);
    }
    return deleted;
  }
}
