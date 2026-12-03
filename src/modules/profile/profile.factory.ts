import type { Database } from "shared-lib-pg";
import { buildProfileHashService } from "../profile-hash/profile-hash.factory.ts";
import { ProfileRepository } from "./profile.repository.ts";
import { ProfileService } from "./profile.service.ts";

export function buildProfileService(database: Database): ProfileService {
  const repository = new ProfileRepository(database);
  const profileHashService = buildProfileHashService(database);
  return new ProfileService(repository, profileHashService);
}
