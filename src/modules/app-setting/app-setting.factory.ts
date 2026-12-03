import type { Database } from "shared-lib-pg";
import { AppSettingRepository } from "./app-setting.repository.ts";
import { AppSettingService } from "./app-setting.service.ts";

export function buildAppSettingService(database: Database): AppSettingService {
  const repository = new AppSettingRepository(database);
  return new AppSettingService(repository);
}
