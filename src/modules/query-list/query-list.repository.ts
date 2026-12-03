import type { QueryConfig, QueryResult } from "pg";
import { sessionPool } from "../../shared/query-helper.ts";
import type { ListQueryRow } from "../../shared/query-types.ts";

export class QueryListRepository {

  async FindDefinition(id: string): Promise<ListQueryRow | undefined> {
    const pool = sessionPool();
    const values = [id];
    const defResult = await pool.query<ListQueryRow>(
      `SELECT id, col, query, default_order, default_limit, params
         FROM query_lists WHERE id = $1 LIMIT 1`,
      values,
    );
    return defResult.rows[0];
  }

  async Execute(text: string, values: unknown[]): Promise<QueryResult> {
    const pool = sessionPool();
    const config: QueryConfig = { text, values };
    return pool.query(config);
  }
}
