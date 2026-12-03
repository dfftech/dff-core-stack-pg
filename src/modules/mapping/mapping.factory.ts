import type { Database } from "shared-lib-pg";
import { MappingRepository } from "./mapping.repository.ts";
import { MappingService } from "./mapping.service.ts";

export function buildMappingService(database: Database): MappingService {
  const repository = new MappingRepository(database);
  return new MappingService(repository);
}
