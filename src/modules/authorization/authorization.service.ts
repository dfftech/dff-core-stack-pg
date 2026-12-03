import { logger } from "shared-lib-pg";
import { FULL_ACCESS_ROLES } from "../../shared/app-roles.ts";
import type { MenuAccessEntity } from "../menu-access/menu-access.entity.ts";
import type { MenuGroupEntity } from "../menu-group/menu-group.entity.ts";
import type { MenuLinkEntity } from "../menu-link/menu-link.entity.ts";
import type { AuthorizationMenuData, AuthorizationRequestDto, PermissionData } from "./authorization.dto.ts";
import type { AuthorizationRepository } from "./authorization.repository.ts";

const ROOT = "ROOT";

function permission(value: boolean): PermissionData {
  return { read: value, create: value, update: value, delete: value };
}

function hasAnyPermission(item: PermissionData): boolean {
  return item.read || item.create || item.update || item.delete;
}

function byPriority(a: AuthorizationMenuData, b: AuthorizationMenuData): number {
  return a.priority - b.priority;
}

function isFullAccessRole(role: string): boolean {
  return FULL_ACCESS_ROLES.includes(role);
}

export class AuthorizationService {
  private readonly repository: AuthorizationRepository;

  constructor(repository: AuthorizationRepository) {
    this.repository = repository;
  }

  ParseRoles(rolesText?: string): string[] {
    const text = String(rolesText ?? "");
    const parts = text.split(",");
    const roles: string[] = [];
    for (const part of parts) {
      const role = part.trim();
      if (role) {
        roles.push(role);
      }
    }
    return roles;
  }

  MergeAccess(rows: MenuAccessEntity[]): Map<string, PermissionData> {
    const merged = new Map<string, PermissionData>();
    for (const row of rows) {
      const current = merged.get(row.menu_link_id);
      if (!current) {
        const first = {
          read: row.read,
          create: row.create,
          update: row.update,
          delete: row.delete,
        };
        merged.set(row.menu_link_id, first);
        continue;
      }
      current.read ||= row.read;
      current.create ||= row.create;
      current.update ||= row.update;
      current.delete ||= row.delete;
    }
    return merged;
  }

  LinkNode(link: MenuLinkEntity, access: PermissionData): AuthorizationMenuData {
    return {
      id: link.id,
      type: "link",
      name: link.name,
      nameLang: link.name_lang,
      icon: link.icon,
      href: link.href,
      priority: link.priority,
      persona: link.persona,
      menuGroupId: link.menu_group_id,
      ...access,
      children: [],
    };
  }

  GroupNode(group: MenuGroupEntity, children: AuthorizationMenuData[], hasFullAccess: boolean): AuthorizationMenuData {
    const readable = hasFullAccess || children.some(hasAnyPermission);
    return {
      id: group.id,
      type: "group",
      name: group.name,
      nameLang: group.name_lang,
      icon: group.icon,
      priority: group.priority,
      persona: group.persona,
      read: readable,
      create: hasFullAccess,
      update: hasFullAccess,
      delete: hasFullAccess,
      children: children.sort(byPriority),
    };
  }

  async MenuService(dto: AuthorizationRequestDto): Promise<AuthorizationMenuData[]> {
    const log = logger();
    const loadLog = { persona: dto.persona, roles: dto.roles };
    log.info("Loading authorization menu", loadLog);
    const hasFullAccess = dto.roles.some(isFullAccessRole);

    const groupsTask = this.repository.ActiveGroups(dto.persona);
    const linksTask = this.repository.ActiveLinks(dto.persona);
    const noAccessRows: MenuAccessEntity[] = [];
    const accessTask = hasFullAccess ? Promise.resolve(noAccessRows) : this.repository.AccessRows(dto.roles);
    const tasks = [groupsTask, linksTask, accessTask] as const;
    const [groups, links, accessRows] = await Promise.all(tasks);

    const access = this.MergeAccess(accessRows);
    const groupMap = new Map<string, MenuGroupEntity>();
    for (const group of groups) {
      groupMap.set(group.id, group);
    }
    const childrenByGroup = new Map<string, AuthorizationMenuData[]>();
    const items: AuthorizationMenuData[] = [];

    for (const link of links) {
      const linkAccess = hasFullAccess ? permission(true) : access.get(link.id) ?? permission(false);
      const node = this.LinkNode(link, linkAccess);
      const groupId = link.menu_group_id;
      if (!groupId || groupId === ROOT || !groupMap.has(groupId)) {
        items.push(node);
        continue;
      }
      const siblings = childrenByGroup.get(groupId) ?? [];
      siblings.push(node);
      childrenByGroup.set(groupId, siblings);
    }

    for (const group of groups) {
      const children = childrenByGroup.get(group.id);
      if (children?.length) {
        const groupNode = this.GroupNode(group, children, hasFullAccess);
        items.push(groupNode);
      }
    }

    return items.sort(byPriority);
  }
}
