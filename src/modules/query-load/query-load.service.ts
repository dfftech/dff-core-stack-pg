import { AppError } from "shared-lib-pg";
import { buildPgQuery, isPublicSession, logSql, mapRows, resolveParams } from "../../shared/query-helper.ts";
import type { QueryLoadRepository } from "./query-load.repository.ts";

export class QueryLoadService {
  private readonly repository: QueryLoadRepository;

  constructor(repository: QueryLoadRepository) {
    this.repository = repository;
  }

  async LoadService(id: string, paramObj: Record<string, string>) {
    try {
      const isPublic = isPublicSession();

      const queryDef = await this.repository.FindDefinition(id);

      if (!queryDef) {
        throw new AppError("RECORD_NOT_EXISTS");
      }

      if (isPublic && !queryDef.is_public) {
        throw new AppError("please contact admin");
      }

      const mergedParams = resolveParams(queryDef.params, paramObj);

      const built = buildPgQuery(queryDef.query, mergedParams);
      if (built.error) {
        throw new AppError(`QUERY_BUILD_ERROR: ${built.error}`);
      }

      const logValues = built.values ?? [];
      await logSql(id, built.text!, logValues);
      const result = await this.repository.Execute(built.text!, built.values);
      const resultRows = (result?.rows as Record<string, unknown>[]) ?? [];
      const data = mapRows(resultRows);
      return data;
    } catch (err: unknown) {
      if (err instanceof AppError) throw err;
      const message = err instanceof Error ? err.message : String(err);
      throw new AppError(`EXECUTION_ERROR: ${message}`);
    }
  }
}
