import type { SearchType } from "dff-util";
import { AppError } from "shared-lib-pg";
import { buildPgQuery, logSql, mapRows, resolveParams, sanitizeOrder } from "../../shared/query-helper.ts";
import type { QueryListRepository } from "./query-list.repository.ts";

export class QueryListService {
  private readonly repository: QueryListRepository;

  constructor(repository: QueryListRepository) {
    this.repository = repository;
  }

  async ListService(id: string, paramObj: Record<string, string>, opts?: SearchType) {
    try {
      const queryDef = await this.repository.FindDefinition(id);

      if (!queryDef) {
        throw new AppError("RECORD_NOT_EXISTS");
      }

      const mergedParams = resolveParams(queryDef.params, paramObj);

      const built = buildPgQuery(queryDef.query, mergedParams);
      if (built.error) {
        throw new AppError(`QUERY_BUILD_ERROR: ${built.error}`);
      }

      const limit = opts?.limit ?? queryDef.default_limit ?? 10;
      const skip = opts?.skip ?? 0;
      const orderBy = opts?.orderBy || queryDef.default_order || "updated_at desc";

      const safeOrder = sanitizeOrder(orderBy);
      let text = built.text!;
      const values = [...(built.values || [])];
      text += ` ORDER BY ${safeOrder}`;
      values.push(limit);
      text += ` LIMIT $${values.length}`;
      values.push(skip);
      text += ` OFFSET $${values.length}`;

      await logSql(id, text, values);
      const result = await this.repository.Execute(text, values);
      const resultRows = (result?.rows as Record<string, unknown>[]) ?? [];
      const data = mapRows(resultRows);
      return { rows: data, col: queryDef.col, limit, skip };
    } catch (err: unknown) {
      if (err instanceof AppError) throw err;
      const message = err instanceof Error ? err.message : String(err);
      throw new AppError(`EXECUTION_ERROR: ${message}`);
    }
  }
}
