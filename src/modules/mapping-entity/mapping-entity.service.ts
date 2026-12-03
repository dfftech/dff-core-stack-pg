import { CallHbs } from "dff-util";
import { AppError, logger } from "shared-lib-pg";
import type { MappingService } from "../mapping/mapping.service.ts";
import type {
  MappedEntityResult,
  MappingBatchEntityDataRequest,
  MappingEntityDataRequest,
  MappingInput,
  MappingRow,
} from "./mapping-entity.dto.ts";

export class MappingEntityService {
  private readonly mappingService: MappingService;

  constructor(mappingService: MappingService) {
    this.mappingService = mappingService;
  }

  HasValue(value: unknown): boolean {
    return value !== null && value !== undefined && value !== "";
  }

  SetPath(target: Record<string, unknown>, path: string, value: unknown): void {
    const parts: string[] = [];
    const rawParts = path.split(".");
    for (const part of rawParts) {
      if (part) parts.push(part);
    }
    let node: Record<string, unknown> = target;
    for (let i = 0; i < parts.length - 1; i++) {
      const key = parts[i];
      const next = node[key];
      if (typeof next !== "object" || next === null || Array.isArray(next)) {
        node[key] = {};
      }
      node = node[key] as Record<string, unknown>;
    }
    node[parts[parts.length - 1]] = value;
  }

  EvaluateCompute(
    expressions: string[] | null | undefined,
    data: MappingInput,
    entityField: string,
  ): { value?: unknown; error?: string } {
    if (!expressions || !expressions.length) return { value: undefined };
    for (const expression of expressions) {
      try {

        const fn = new Function("data", `"use strict"; return (${expression});`);
        const result = fn(data);
        if (result !== null && result !== undefined) return { value: result };
      } catch (err) {
        const reason = err instanceof Error ? err.message : String(err);
        return { error: `Could not compute field "${entityField}": ${reason}` };
      }
    }
    return { value: null };
  }

  ResolveInputValue(inputField: string | null | undefined, data: MappingInput): unknown {
    if (!inputField) return null;
    const raw = (data as Record<string, unknown>)[inputField];
    if (raw === undefined) return null;
    return typeof raw === "string" ? raw.trim() : raw;
  }

  async EvaluateAiSummary(
    aiSummary: string | null | undefined,
    data: MappingInput,
    entityField: string,
  ): Promise<{ value: unknown; error?: string | undefined }> {
    if (this.HasValue(aiSummary) && aiSummary?.includes("{{")) {
      aiSummary = (await CallHbs(aiSummary, data)) as string;
    }

    return { value: null };
  }

  async ResolveRowValue(row: MappingRow, data: MappingInput): Promise<{ value: unknown; error?: string }> {
    const inputField: string | null = row.inputField ?? null;
    const compute: string[] | null = row.compute ?? null;
    const aiSummary: string | null = row.aiSummary ?? null;

    const inputValue = this.ResolveInputValue(inputField, data);
    if (this.HasValue(inputValue)) return { value: inputValue };

    if (compute && compute.length) {
      const computed = this.EvaluateCompute(compute, data, row.entityField);
      if (computed.error) return { value: undefined, error: computed.error };
      return { value: computed.value === undefined ? null : computed.value };
    }

    return await this.EvaluateAiSummary(aiSummary, data, row.entityField);
  }

  async ResolveEntityId(rows: MappingRow[], data: MappingInput): Promise<string> {
    let idRow: MappingRow | undefined;
    for (const row of rows) {
      if (row.entityField === "id") {
        idRow = row;
        break;
      }
    }
    if (!idRow) return "unknown";
    const { value, error } = await this.ResolveRowValue(idRow, data);
    if (error || !this.HasValue(value)) return "unknown";
    return String(value);
  }

  IsPlainObject(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === "object" && !Array.isArray(value);
  }

  async MapOne(rows: MappingRow[], itemData: MappingInput): Promise<MappedEntityResult> {
    const log = logger();
    const entityId = await this.ResolveEntityId(rows, itemData);
    const startData = { id: entityId, ruleCount: rows.length };
    log.debug("Mapping entity record", startData);

    const result: Record<string, unknown> = {};
    const containerPaths = new Set<string>();
    const computeErrors: string[] = [];
    const missingRequired: string[] = [];

    for (const row of rows) {
      const entityField: string = row.entityField;
      const inputField: string | null = row.inputField ?? null;

      if (entityField.includes(".")) {
        const pathParts = entityField.split(".");
        containerPaths.add(pathParts[0]);
      }

      const { value, error } = await this.ResolveRowValue(row, itemData);
      if (error) {
        const computeLog = { id: entityId, entityField, error };
        log.warn("Compute expression failed for entity field", computeLog);
        computeErrors.push(error);
        continue;
      }

      if (row.isRequired && !this.HasValue(value)) {
        const source = inputField ? ` (input field "${inputField}")` : "";
        missingRequired.push(`${entityField}${source}`);
        continue;
      }

      if (this.HasValue(value)) this.SetPath(result, entityField, value);
    }

    if (computeErrors.length) {
      const error = computeErrors.join("; ");
      const failLog = { id: entityId, error };
      log.warn("Entity mapping failed: compute error(s)", failLog);
      return { id: entityId, data: null, error };
    }
    if (missingRequired.length) {
      const fields = missingRequired.join(", ");
      const error = `Missing required value(s) for: ${fields}`;
      const missingLog = { id: entityId, error, fields: missingRequired };
      log.warn("Entity mapping failed: missing required field(s)", missingLog);
      return { id: entityId, data: null, error };
    }

    for (const container of containerPaths) {
      if (!(container in result)) result[container] = {};
    }

    const resultKeys = Object.keys(result);
    const successLog = { id: entityId, fieldCount: resultKeys.length };
    log.info("Entity mapped successfully", successLog);
    return { id: entityId, data: result };
  }

  async LoadRows(type: string): Promise<MappingRow[]> {
    const log = logger();
    const text = String(type ?? "");
    const value = text.trim();
    if (!value) return [];
    let rows: MappingRow[];
    try {
      rows = (await this.mappingService.TypeService(value)) as MappingRow[];
    } catch (error) {
      const errorLog = { type: value, error: String(error) };
      log.error("Failed to load mapping rules", errorLog);
      rows = [];
    }
    if (!rows.length) {
      const emptyLog = { type: value };
      log.warn("No active mapping rules found for type", emptyLog);
    }
    return rows;
  }

  async EntityDataService(input: MappingEntityDataRequest): Promise<Record<string, unknown>> {
    const log = logger();
    const rawType = String(input?.type ?? "");
    const type = rawType.trim();
    const isValidData = this.IsPlainObject(input?.data);
    const data = (isValidData ? input.data : {}) as MappingInput;
    const requestLog = { type };
    log.info("Entity data mapping requested", requestLog);

    const rows = await this.LoadRows(type);
    const entityId = await this.ResolveEntityId(rows, data);

    if (!type) {
      const error = `[id: ${entityId}] Mapping "type" is required`;
      const rejectLog = { id: entityId };
      log.warn("Entity data mapping rejected: missing type", rejectLog);
      throw new AppError(error);
    }
    if (!isValidData) {
      const error = `[id: ${entityId}] Mapping "data" must be a JSON object`;
      const rejectLog = { id: entityId, type };
      log.warn("Entity data mapping rejected: invalid data shape", rejectLog);
      throw new AppError(error);
    }
    if (!rows.length) {
      const error = `No active mapping rules found for type "${type}"`;
      const rejectLog = { id: entityId, type };
      log.warn("Entity data mapping rejected: no active mapping rules", rejectLog);
      throw new AppError(error);
    }

    const { id, data: mapped, error } = await this.MapOne(rows, data);
    if (error) {
      const failLog = { id, type, error };
      log.error("Entity data mapping failed", failLog);
      throw new AppError(`[id: ${id}] ${error}`);
    }
    const successLog = { id, type };
    log.info("Entity data mapping succeeded", successLog);
    return mapped as Record<string, unknown>;
  }

  SkippedItem(type: string): MappedEntityResult {
    const log = logger();
    const skipLog = { type };
    log.warn("Batch item skipped: not a JSON object", skipLog);
    return { id: "unknown", data: null, error: "Item must be a JSON object" };
  }

  async BatchEntityDataService(input: MappingBatchEntityDataRequest): Promise<MappedEntityResult[]> {
    const log = logger();
    const rawType = String(input?.type ?? "");
    const type = rawType.trim();
    const hasItems = Array.isArray(input?.items) && input.items.length > 0;
    const items = (hasItems ? input.items : []) as unknown[];
    let firstPlainItem: MappingInput = {};
    for (const item of items) {
      if (this.IsPlainObject(item)) {
        firstPlainItem = item as MappingInput;
        break;
      }
    }
    const requestLog = { type, itemCount: items.length };
    log.info("Batch entity data mapping requested", requestLog);

    const rows = await this.LoadRows(type);
    const entityId = await this.ResolveEntityId(rows, firstPlainItem);

    if (!type) {
      const rejectLog = { id: entityId };
      log.warn("Batch entity data mapping rejected: missing type", rejectLog);
      throw new AppError(`[id: ${entityId}] Mapping "type" is required`);
    }
    if (!hasItems) {
      const rejectLog = { id: entityId, type };
      log.warn("Batch entity data mapping rejected: items must be a non-empty array", rejectLog);
      throw new AppError(`[id: ${entityId}] Mapping "items" must be a non-empty array`);
    }
    if (!rows.length) {
      const rejectLog = { id: entityId, type };
      log.warn("Batch entity data mapping rejected: no active mapping rules", rejectLog);
      throw new AppError(`No active mapping rules found for type "${type}"`);
    }

    const pending: Array<Promise<MappedEntityResult> | MappedEntityResult> = [];
    for (const item of items) {
      if (this.IsPlainObject(item)) {
        const mapping = this.MapOne(rows, item as MappingInput);
        pending.push(mapping);
      } else {
        const skipped = this.SkippedItem(type);
        pending.push(skipped);
      }
    }
    const results = await Promise.all(pending);

    let succeeded = 0;
    for (const result of results) {
      if (result.data !== null) succeeded += 1;
    }
    const failed = results.length - succeeded;
    const doneLog = { type, total: results.length, succeeded, failed };
    log.info("Batch entity data mapping completed", doneLog);

    return results;
  }
}
