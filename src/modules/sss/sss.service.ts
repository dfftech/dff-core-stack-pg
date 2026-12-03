import { toKebabCase } from "dff-util";
import { randomUUID } from "node:crypto";
import { AppError, branch_id, logger, tenant_id } from "shared-lib-pg";
import { serviceConfig } from "../../config.ts";
import { SETTING_S3_PRIVATE, SETTING_S3_PUBLIC, settingNumber, settingText } from "../../shared/app-settings.ts";
import type { AppSettingService } from "../app-setting/app-setting.service.ts";
import type { SssUrlRequest } from "./sss.dto.ts";
import { PublicS3Url, SignS3Url, type S3SignConfig } from "./sss.helper.ts";

const DEFAULT_PROVIDER = "admin";

type SssUrls = { upload: string; download: string; key: string; access: "private" | "public" };

function trimSlashes(part: string): string {
  return part.replace(/^\/+|\/+$/g, "");
}

export class SssService {
  private readonly appSettingService: AppSettingService;

  constructor(appSettingService: AppSettingService) {
    this.appSettingService = appSettingService;
  }

  UniqueKey(fileName: string, folder: string): string {
    const lastDot = fileName.lastIndexOf(".");
    const name = lastDot !== -1 ? fileName.substring(0, lastDot) : fileName;
    const ext = lastDot !== -1 ? fileName.substring(lastDot) : "";
    const uuid = randomUUID();
    const unique = `${name}-${uuid}${ext}`;
    const prefix = trimSlashes(folder);
    return prefix ? `${prefix}/${unique}` : unique;
  }

  SettingId(isPrivate: boolean): string {
    return isPrivate ? SETTING_S3_PRIVATE : SETTING_S3_PUBLIC;
  }

  Provider(): string {
    const branchText = String(branch_id() || "");
    const branch = branchText.trim();
    if (branch) return branch;
    const tenantText = String(tenant_id() || "");
    const tenant = tenantText.trim();
    if (tenant) return tenant;
    return DEFAULT_PROVIDER;
  }

  EnvBucket(isPrivate: boolean): string {
    return isPrivate ? serviceConfig.s3.privateBucket : serviceConfig.s3.publicBucket;
  }

  AwsConfig(s3: Record<string, unknown>, isPrivate: boolean): S3SignConfig | null {
    const bucket = settingText(s3, "bucket") || this.EnvBucket(isPrivate) || "";
    const accessKey = settingText(s3, "access_key") || serviceConfig.s3.accessKey || "";
    const secretKey = settingText(s3, "secret_key") || serviceConfig.s3.secretKey || "";
    if (!bucket || !accessKey || !secretKey) return null;
    return {
      bucket,
      region: settingText(s3, "region") || serviceConfig.s3.region || "us-east-1",
      accessKey,
      secretKey,
      endpoint: settingText(s3, "endpoint") || serviceConfig.s3.endpoint || undefined,
    };
  }

  AwsUrls(key: string, isPrivate: boolean, cfg: S3SignConfig, baseUrl: string, ttl: number): SssUrls {
    const upload = SignS3Url("PUT", key, cfg, ttl);
    const download = isPrivate ? SignS3Url("GET", key, cfg, ttl) : PublicS3Url(key, cfg, baseUrl);
    return { upload, download, key, access: isPrivate ? "private" : "public" };
  }

  RootFolder(s3: Record<string, unknown>): string {
    const folder = settingText(s3, "folder") || serviceConfig.s3.folder || "";
    if (folder !== "<tenant>") return folder;
    const tenantText = String(tenant_id() || "");
    return tenantText.trim();
  }

  async UrlService(input: SssUrlRequest) {
    const log = logger();
    try {
      const fileNameText = String(input.fileName || "");
      const fileName = fileNameText.trim();
      if (!fileName) throw new AppError("INVALID_DATA");
      const typeText = String(input.type ?? "");
      const type = typeText.trim();
      if (!type) throw new AppError("INVALID_TYPE");
      const provider = this.Provider();
      const providerFolder = toKebabCase(provider);
      const typeFolder = toKebabCase(type);
      const isPrivate = input.private === true;
      const settingId = this.SettingId(isPrivate);
      const s3 = await this.appSettingService.DataByIdService(settingId);
      if (s3.enabled === false) throw new AppError("S3_NOT_CONFIGURED");
      const rootFolder = this.RootFolder(s3);
      const folderParts: string[] = [];
      for (const part of [rootFolder, providerFolder, typeFolder]) {
        const trimmed = trimSlashes(part);
        if (trimmed) folderParts.push(trimmed);
      }
      const folder = folderParts.join("/");
      const rawBaseUrl = settingText(s3, "base_url") || serviceConfig.s3.baseUrl || "";
      const baseUrl = rawBaseUrl.replace(/\/+$/, "");
      const ttl = settingNumber(s3, "expires", Number(serviceConfig.s3.expires) || 300);
      const key = this.UniqueKey(fileName, folder);
      const aws = this.AwsConfig(s3, isPrivate);
      if (!aws) throw new AppError("S3_NOT_CONFIGURED");
      const data = this.AwsUrls(key, isPrivate, aws, baseUrl, ttl);
      const logData = { access: data.access, provider, type };
      log.info(`Generated sss url for ${key}`, logData);
      return { ...data, provider, type };
    } catch (error) {
      log.error(`Failed to generate sss url: ${error}`);
      throw error;
    }
  }
}
