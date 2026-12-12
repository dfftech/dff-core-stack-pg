import { logger, tenant_id, toViewMapper } from "shared-lib-pg";
import { SETTING_BRANDING_COMPANY } from "../../shared/app-settings.ts";
import type { AppSettingService } from "../app-setting/app-setting.service.ts";
import type { LocaleBasicRow } from "../locale/locale.repository.ts";
import type { LocaleService } from "../locale/locale.service.ts";

export type CompanyDetails = Record<string, unknown> & { tenant: string; locales: LocaleBasicRow[] };

export class UtilService {
  private readonly appSettingService: AppSettingService;

  private readonly localeService: LocaleService;

  constructor(appSettingService: AppSettingService, localeService: LocaleService) {
    this.appSettingService = appSettingService;
    this.localeService = localeService;
  }

  Tenant(): string {
    const tenantText = String(tenant_id() || "core");
    return tenantText.trim();
  }

  async CompanyDetailsService(): Promise<CompanyDetails> {
    const log = logger();
    try {
      const settingCall = this.appSettingService.DataByIdService(SETTING_BRANDING_COMPANY);
      const localeCall = this.localeService.ActiveBasicService();
      const [company, locales] = await Promise.all([settingCall, localeCall]);
      const tenant = this.Tenant();
      const data = toViewMapper({ ...company, tenant, locales });
      return data;
    } catch (error) {
      log.error(`Failed to load company details: ${error}`);
      throw error;
    }
  }
}

