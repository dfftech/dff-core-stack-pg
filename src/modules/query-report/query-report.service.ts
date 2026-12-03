import { AppError } from "shared-lib-pg";
import { buildPgQuery, logSql, mapRows, resolveParams } from "../../shared/query-helper.ts";
import type { QueryReportRepository } from "./query-report.repository.ts";

export class QueryReportService {
  private readonly repository: QueryReportRepository;

  constructor(repository: QueryReportRepository) {
    this.repository = repository;
  }

  async ReportService(id: string, paramObj: Record<string, string>) {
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

      const logValues = built.values ?? [];
      await logSql(id, built.text!, logValues);
      const result = await this.repository.Execute(built.text!, built.values);
      const resultRows = (result?.rows as Record<string, unknown>[]) ?? [];
      const data = mapRows(resultRows);
      return { data, queryId: queryDef.id };
    } catch (err: unknown) {
      if (err instanceof AppError) throw err;
      const message = err instanceof Error ? err.message : String(err);
      throw new AppError(`EXECUTION_ERROR: ${message}`);
    }
  }
}
