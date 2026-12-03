import { CallLangText, toEntityMapper } from "dff-util";
import type { SQL } from "drizzle-orm";
import { AppError, logger, session_user } from "shared-lib-pg";
import type {
  TranslationDataDto,
  TranslationFillDto,
  TranslationLangDto,
  TranslationSaveDto,
  TranslationSearchDto,
  TranslationTextDto,
} from "./translation.dto.ts";
import type { TranslationEntity } from "./translation.entity.ts";
import { DEFAULT_LANG, TranslationMapper } from "./translation.mapper.ts";
import type { TranslationRepository } from "./translation.repository.ts";

const LANG_PATTERN = /^[a-zA-Z]{2}-[a-zA-Z]{2}$/;

export class TranslationService {
  private readonly repository: TranslationRepository;

  constructor(repository: TranslationRepository) {
    this.repository = repository;
  }

  AuditUpdate(entity: TranslationEntity, isNew: boolean): TranslationEntity {
    const now = new Date();
    const user = session_user();
    const by = user?.id ?? "System";
    const created = isNew ? { createdOn: now, createdBy: by } : {};
    return { ...entity, updatedOn: now, updatedBy: by, ...created } as TranslationEntity;
  }

  async EntityByIdService(id: string): Promise<Record<string, unknown> | null> {
    const entity = await this.repository.FindById(id);
    if (!entity) return null;
    return TranslationMapper.ToView(entity);
  }

  SaveValidation(dto: TranslationSaveDto): string | null {
    if (!dto.type || dto.type.includes(".")) return "INVALID_TRANSLATION_TYPE";
    if (!dto.key || dto.key.includes(".")) return "INVALID_TRANSLATION_KEY";
    return null;
  }

  async SaveService(dto: TranslationSaveDto): Promise<Record<string, unknown>> {
    const log = logger();
    try {
      const invalid = this.SaveValidation(dto);
      if (invalid) throw new AppError(invalid);
      const id = `${dto.type}_${dto.key}`;
      const found = await this.repository.FindById(id);
      const existing = found ?? null;
      const existingData = TranslationMapper.LangMap(existing?.data);
      const dtoData = TranslationMapper.LangMap(dto.data);
      const data = { ...existingData, ...dtoData };
      const values = {
        ...dto,
        id,
        type: dto.type,
        key: dto.key,
        data,
        active: dto.active ?? existing?.active ?? true,
      };
      const mapped = toEntityMapper(values) as TranslationEntity;
      const merged = { ...(existing ?? {}), ...mapped, data } as TranslationEntity;
      const isNew = !existing;
      const audited = this.AuditUpdate(merged, isNew);
      const entity = await this.repository.Save(audited, isNew);
      log.info(`Saved translation: ${entity.id}`);
      return TranslationMapper.ToView(entity);
    } catch (error) {
      log.error(`Failed to save translation: ${error}`);
      throw error;
    }
  }

  async SearchService(input: TranslationSearchDto) {
    const where = this.repository.SearchWhere(input);
    if (where && "error" in where) throw new AppError(where.error);
    const limit = input.limit ?? 10;
    const skip = input.skip ?? 0;
    const page = await this.repository.Search(where as SQL | undefined, limit, skip);
    const data = TranslationMapper.ToViewList(page.rows);
    return { data, total: page.total, skip, limit };
  }

  async FetchActiveByTypeService(common: boolean): Promise<TranslationEntity[]> {
    return this.repository.FindActiveByType(common);
  }

  async DataService(dto: TranslationDataDto) {
    const typed = this.repository.TypeLangWhere(dto.type, dto.lang);
    if (!Array.isArray(typed)) throw new AppError(typed.error);
    const rows = await this.repository.FindData(typed);
    return TranslationMapper.ToViewList(rows);
  }

  async LangService(dto: TranslationLangDto) {
    if (dto.lang && !LANG_PATTERN.test(dto.lang)) {
      throw new AppError("INVALID_LANG");
    }
    const common = await this.FetchActiveByTypeService(true);
    const others = await this.FetchActiveByTypeService(false);
    const byKey = TranslationMapper.OverlayKeys(common, others);
    return TranslationMapper.ToLangResponse(byKey, dto.lang);
  }

  async TextService(dto: TranslationTextDto) {
    const log = logger();
    try {
      if (!dto.text || !dto.target) throw new AppError("INVALID_DATA");
      const source = dto.source || DEFAULT_LANG;
      if (source === dto.target) return { text: dto.text, source, target: dto.target };
      const text = await CallLangText(dto.text, source, dto.target);
      return { text, source, target: dto.target };
    } catch (error) {
      log.error(`Failed to translate text: ${error}`);
      throw error;
    }
  }

  async MapService(lang: string) {
    const dto = { lang: lang || DEFAULT_LANG };
    return this.LangService(dto);
  }

  async FillService(dto: TranslationFillDto) {
    const log = logger();
    try {
      if (!dto.lang || !LANG_PATTERN.test(dto.lang)) {
        throw new AppError("INVALID_LANG");
      }
      const source = dto.source || DEFAULT_LANG;
      if (source === dto.lang) return { saved: 0 };
      const rows = await this.repository.FindActive();
      const saved = await this.FillRowsService(rows, source, dto.lang);
      const logData = { saved };
      log.info(`Filled translation data for ${dto.lang}`, logData);
      return { saved, lang: dto.lang, source };
    } catch (error) {
      log.error(`Failed to fill translations: ${error}`);
      throw error;
    }
  }

  async FillRowsService(rows: TranslationEntity[], source: string, lang: string): Promise<number> {
    let saved = 0;
    for (const row of rows) {
      const data = TranslationMapper.LangMap(row.data);
      if (data[lang] || !data[source]) continue;
      data[lang] = await CallLangText(data[source], source, lang);
      const saveDto = {
        id: row.id,
        type: row.type,
        key: row.key,
        data,
        active: row.active,
      };
      const result = await this.SaveService(saveDto);
      if (result.data) saved += 1;
    }
    return saved;
  }
}
