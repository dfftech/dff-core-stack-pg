import { AppCodeByType } from "dff-util";
import { logger, session_user } from "shared-lib-pg";
import type { MenuLinkService } from "../menu-link/menu-link.service.ts";
import type { MenuLinksData } from "../menu-link/menu-link.types.ts";
import type { MenuGroupSaveDto, MenuGroupUpsertData, SearchMenuGroupsDto } from "./menu-group.dto.ts";
import type { MenuGroupEntity } from "./menu-group.entity.ts";
import { MenuGroupMapper } from "./menu-group.mapper.ts";
import type { MenuGroupRepository } from "./menu-group.repository.ts";
import type { MenuGroupsData } from "./menu-group.types.ts";

const appCodeByType = AppCodeByType as unknown as (name: string, type?: string | null) => string;

export type MenuGroupWithLinks = MenuGroupsData & { links: unknown[] };

export class MenuGroupService {
  private readonly repository: MenuGroupRepository;

  private readonly menuLinkService: MenuLinkService;

  constructor(repository: MenuGroupRepository, menuLinkService: MenuLinkService) {
    this.repository = repository;
    this.menuLinkService = menuLinkService;
  }

  AuditUpdate(entity: MenuGroupEntity, isNew: boolean): MenuGroupEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { created_at: now, created_by: by } : {};
    return { ...entity, updated_at: now, updated_by: by, ...created };
  }

  async FindById(id: string): Promise<MenuGroupsData | null> {
    const entity = await this.repository.FindById(id);
    return entity ? MenuGroupMapper.ToView(entity) : null;
  }

  async Query(dto: SearchMenuGroupsDto): Promise<{ data: MenuGroupsData[]; total: number }> {
    const limit = dto.limit || 10;
    const skip = ((dto.page || 1) - 1) * limit;
    const page = await this.repository.Query(dto, limit, skip);
    const data = MenuGroupMapper.ToViewList(page.rows);
    return { data, total: page.total };
  }

  async Upsert(data: MenuGroupUpsertData): Promise<MenuGroupsData> {
    const found = await this.repository.FindById(data.id);
    const existing = found ?? null;
    const values = {
      ...(existing ?? {}),
      id: data.id,
      active: data.active,
      icon: data.icon,
      name: data.name,
      name_lang: data.nameLang,
      priority: data.priority,
      persona: data.persona,
    } as MenuGroupEntity;
    const isNew = !existing;
    const audited = this.AuditUpdate(values, isNew);
    const entity = await this.repository.Save(audited, isNew);
    return MenuGroupMapper.ToView(entity);
  }

  linksFor(groupId: string, persona?: string) {
    const query = {
      menuGroupId: groupId,
      persona,
      active: true,
      orderBy: "priority",
      order: "ASC",
      page: 1,
      limit: 1000,
    };
    return this.menuLinkService.Query(query);
  }

  async SaveService(dto: MenuGroupSaveDto): Promise<MenuGroupsData> {
    const log = logger();
    const id = dto.id || appCodeByType(dto.nameLang?.["en-US"] || dto.name || "menu_group", dto.persona);
    const createLog = { name: dto.nameLang?.["en-US"] };
    log.info("Creating menu group", createLog);
    const existing = await this.FindById(id);
    if (existing && !dto.id) {
      throw new Error(`Menu group already exists with id ${id}`);
    }
    const data = {
      id,
      active: dto.active !== undefined ? dto.active : true,
      icon: dto.icon,
      name: dto.name || dto.nameLang?.["en-US"] || "",
      nameLang: dto.nameLang,
      priority: dto.priority,
      persona: dto.persona,
    };
    const saved = await this.Upsert(data);
    const savedLog = { id: saved.id };
    log.info("Menu group created", savedLog);
    return saved;
  }

  async EntityByIdService(id: string) {
    const log = logger();
    const idLog = { id };
    log.info("Getting menu group", idLog);
    const menuGroup = await this.FindById(id);
    if (!menuGroup) {
      log.warn("Menu group not found", idLog);
      return null;
    }
    const linkPage = await this.linksFor(menuGroup.id, menuGroup.persona);
    const links = linkPage.data;
    return { ...menuGroup, links };
  }

  async AttachLinks(group: MenuGroupsData): Promise<MenuGroupWithLinks> {
    const linkPage = await this.linksFor(group.id, group.persona);
    const links = linkPage.data;
    return { ...group, links };
  }

  async SearchService(dto: SearchMenuGroupsDto) {
    const log = logger();
    const searchLog = { searchTerm: dto.searchTerm };
    log.info("Searching menu groups", searchLog);
    const { data: groups } = await this.Query(dto);
    const tasks: Promise<MenuGroupWithLinks>[] = [];
    for (const group of groups) {
      const task = this.AttachLinks(group);
      tasks.push(task);
    }
    const dataWithLinks = await Promise.all(tasks);
    const rootQuery = {
      menuGroupId: "ROOT",
      active: dto.active,
      persona: dto.persona,
      orderBy: "priority",
      order: "ASC",
      page: 1,
      limit: 1000,
    };
    const rootPage = await this.menuLinkService.Query(rootQuery);
    const rootLinks: MenuLinksData[] = rootPage.data;
    if (rootLinks.length > 0) {
      const rootGroup = {
        id: "ROOT",
        active: true,
        icon: "root",
        name: "Root",
        nameLang: { "en-US": "Root" },
        priority: 0,
        persona: dto.persona || "",
        links: rootLinks,
        createdAt: new Date(),
        createdBy: "system",
        updatedAt: new Date(),
        updatedBy: "system",
      } as MenuGroupWithLinks;
      dataWithLinks.unshift(rootGroup);
    }
    return { data: dataWithLinks, total: dataWithLinks.length };
  }

  async DeleteService(id: string): Promise<boolean> {
    const log = logger();
    const idLog = { id };
    log.info("Deleting menu group", idLog);
    const deleted = await this.repository.Delete(id);
    if (deleted) {
      log.info("Menu group deleted successfully", idLog);
    } else {
      log.warn("Menu group not found for deletion", idLog);
    }
    return deleted;
  }
}
