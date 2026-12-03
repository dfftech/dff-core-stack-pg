import type { QueryConfig, QueryResult } from "pg";
import { sessionPool } from "../../shared/query-helper.ts";
import type { LoadQueryRow } from "../../shared/query-types.ts";

export class QueryLoadRepository {

  async FindDefinition(id: string): Promise<LoadQueryRow | undefined> {
    const pool = sessionPool();
    const values = [id];
    const defResult = await pool.query<LoadQueryRow>(
      `SELECT id, query, params, is_public
         FROM query_loads WHERE id = $1 LIMIT 1`,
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
