import type { Database } from "shared-lib-pg";
import { LocaleRepository } from "./locale.repository.ts";
import { LocaleService } from "./locale.service.ts";

export function buildLocaleService(database: Database): LocaleService {
  const repository = new LocaleRepository(database);
  return new LocaleService(repository);
}
