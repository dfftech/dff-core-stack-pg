import { session_meta } from "shared-lib-pg";
import type { HealthView } from "./health.dto.ts";

export class HealthService {
  private readonly version: string;

  constructor(version: string) {
    this.version = version;
  }

  async CheckService(id: string, query?: string): Promise<HealthView> {
    const tenant = String(id);
    const version = this.version;
    const { logger } = session_meta();
    const logData = { tenant, version, query };
    await logger.info("Processing health request", logData);
    return {
      message: "Health Check Pass",
      tenant,
      version,
      query: query ? { query } : undefined,
    };
  }
}
