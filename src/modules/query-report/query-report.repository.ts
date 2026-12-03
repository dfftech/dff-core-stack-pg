import type { QueryConfig, QueryResult } from "pg";
import { sessionPool } from "../../shared/query-helper.ts";
import type { ReportQueryRow } from "../../shared/query-types.ts";

export class QueryReportRepository {

  async FindDefinition(id: string): Promise<ReportQueryRow | undefined> {
    const pool = sessionPool();
    const values = [id];
    const defResult = await pool.query<ReportQueryRow>(
      `SELECT id, type, display_name, name, query, params
         FROM query_reports WHERE id = $1 LIMIT 1`,
      values,
    );
    return defResult.rows[0];
  }

  async Execute(text: string, values?: unknown[]): Promise<QueryResult> {
    const pool = sessionPool();
    const config: QueryConfig = { text, values };
    return pool.query(config);
  }
}
