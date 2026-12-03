import type { Database } from "shared-lib-pg";
import { buildAppSettingService } from "../app-setting/app-setting.factory.ts";
import { buildTemplateService } from "../template/template.factory.ts";
import { MailGraphService } from "./mail.graph.ts";
import { MailHelper } from "./mail.helper.ts";
import { MailService } from "./mail.service.ts";

export function buildMailService(database: Database): MailService {
  const appSettingService = buildAppSettingService(database);
  const templateService = buildTemplateService(database);
  const graphService = new MailGraphService(appSettingService);
  const mailHelper = new MailHelper(appSettingService, graphService);
  return new MailService(templateService, mailHelper);
}
