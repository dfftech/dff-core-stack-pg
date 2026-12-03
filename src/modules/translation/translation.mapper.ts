import { toViewMapper } from "dff-util";
import type { TranslationKeyMap } from "./translation.dto.ts";
import type { TranslationEntity } from "./translation.entity.ts";

export const DEFAULT_LANG = "en-US";

export class TranslationMapper {

  static LangMap(value: unknown): Record<string, string> {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const out: Record<string, string> = {};
    const entries = Object.entries(value as Record<string, unknown>);
    for (const [k, v] of entries) {
      if (typeof v === "string") out[k] = v;
    }
    return out;
  }

  static OverlayKeys(common: TranslationEntity[], others: TranslationEntity[]): TranslationKeyMap {
    const byKey: TranslationKeyMap = {};
    for (const row of common) byKey[row.key] = TranslationMapper.LangMap(row.data);
    for (const row of others) byKey[row.key] = TranslationMapper.LangMap(row.data);
    return byKey;
  }

  static ToLangResponse(byKey: TranslationKeyMap, lang?: string): TranslationKeyMap {
    const found: string[] = [];
    const maps = Object.values(byKey);
    for (const map of maps) {
      const keys = Object.keys(map);
      found.push(...keys);
    }
    const defaultAndFound = [DEFAULT_LANG, ...found];
    const uniqueLocales = new Set(defaultAndFound);
    const locales = lang ? [lang] : [...uniqueLocales];
    const data: TranslationKeyMap = {};
    const keyEntries = Object.entries(byKey);
    for (const loc of locales) {
      data[loc] = {};
      for (const [key, map] of keyEntries) {
        const value = map[loc] || map[DEFAULT_LANG];
        if (value) data[loc][key] = value;
      }
    }
    return data;
  }

  static ToView(entity: TranslationEntity): Record<string, unknown> {
    return toViewMapper(entity);
  }

  static ToViewList(entities: TranslationEntity[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const entity of entities) {
      const view = TranslationMapper.ToView(entity);
      views.push(view);
    }
    return views;
  }
}
