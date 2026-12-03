import type { Database } from "shared-lib-pg";
import { TemplateRepository } from "./template.repository.ts";
import { TemplateService } from "./template.service.ts";

export function buildTemplateService(database: Database): TemplateService {
  const repository = new TemplateRepository(database);
  return new TemplateService(repository);
}
