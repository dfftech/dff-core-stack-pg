import type { Database } from "shared-lib-pg";
import { ProfileHashRepository } from "./profile-hash.repository.ts";
import { ProfileHashService } from "./profile-hash.service.ts";

export function buildProfileHashService(database: Database): ProfileHashService {
  const repository = new ProfileHashRepository(database);
  return new ProfileHashService(repository);
}
