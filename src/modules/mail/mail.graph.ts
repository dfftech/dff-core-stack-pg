import { logger } from "shared-lib-pg";
import { serviceConfig } from "../../config.ts";
import { SETTING_SMTP, settingText } from "../../shared/app-settings.ts";
import type { AppSettingService } from "../app-setting/app-setting.service.ts";

interface GraphTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  error?: string;
  error_description?: string;
}

interface GraphMailRecipient {
  emailAddress: {
    address: string;
  };
}

interface GraphMailBody {
  contentType: "HTML" | "Text";
  content: string;
}

interface GraphMailMessage {
  subject: string;
  body: GraphMailBody;
  toRecipients: GraphMailRecipient[];
  ccRecipients?: GraphMailRecipient[];
  bccRecipients?: GraphMailRecipient[];
}

interface GraphSendMailRequest {
  message: GraphMailMessage;
  saveToSentItems: boolean;
}

type GraphConfig = {
  tenantId: string;
  clientId: string;
  clientSecret: string;
  sender: string;
};

function toGraphRecipients(addresses: string[]): GraphMailRecipient[] {
  const recipients: GraphMailRecipient[] = [];
  for (const address of addresses) {
    const emailAddress = { address };
    recipients.push({ emailAddress });
  }
  return recipients;
}

function normalizeEmails(emails: string | string[]): string[] {
  const list: string[] = [];
  if (typeof emails === "string") {
    const parts = emails.split(",");
    for (const part of parts) {
      const email = part.trim();
      if (email.length > 0) list.push(email);
    }
    return list;
  }
  for (const email of emails) {
    if (email && email.length > 0) list.push(email);
  }
  return list;
}

function buildMessageId(): string {
  const random = Math.random();
  const randomText = random.toString(36);
  const suffix = randomText.substr(2, 9);
  const now = Date.now();
  return `graph-${now}-${suffix}`;
}

export class MailGraphService {

  private static tokenCache: { token: string; expiresAt: number } | null = null;

  private readonly appSettingService: AppSettingService;

  constructor(appSettingService: AppSettingService) {
    this.appSettingService = appSettingService;
  }

  private async loadGraphConfig(settingData?: Record<string, unknown>): Promise<GraphConfig> {
    const data = settingData || (await this.appSettingService.DataByIdService(SETTING_SMTP));
    const tenantId = settingText(data, "graph_tenant_id") || serviceConfig.mailGraph.tenantId || "";
    const clientId = settingText(data, "graph_client_id") || serviceConfig.mailGraph.clientId || "";
    const clientSecret = settingText(data, "graph_client_secret") || serviceConfig.mailGraph.clientSecret || "";
    const sender = settingText(data, "graph_sender") || serviceConfig.mailGraph.sender || "";
    const log = logger();
    log.info(
      `Graph mail configuration loaded: tenant=${tenantId ? "configured" : "missing"}, client=${clientId ? "configured" : "missing"}, secret=${clientSecret ? "configured" : "missing"}, sender=${sender ? "configured" : "missing"}`,
    );
    return { tenantId, clientId, clientSecret, sender };
  }

  async getToken(settingData?: Record<string, unknown>): Promise<string> {
    const log = logger();

    const cached = MailGraphService.tokenCache;
    if (cached && cached.expiresAt > Date.now()) {
      log.info("Graph mail: using cached access token");
      return cached.token;
    }

    const { tenantId, clientId, clientSecret } = await this.loadGraphConfig(settingData);
    if (!tenantId || !clientId || !clientSecret) {
      throw new Error("Graph credentials not configured (graph_tenant_id, graph_client_id, graph_client_secret)");
    }

    const tokenUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;

    try {
      log.info("Graph mail: requesting access token");
      const form = {
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
        scope: "https://graph.microsoft.com/.default",
      };
      const params = new URLSearchParams(form);
      const body = params.toString();
      const headers = { "Content-Type": "application/x-www-form-urlencoded" };
      const request = { method: "POST", headers, body };
      const response = await fetch(tokenUrl, request);

      const data = (await response.json()) as GraphTokenResponse;

      if (!response.ok || !data.access_token) {
        throw new Error(`Token request failed [${response.status}]: ${data.error}: ${data.error_description}`);
      }

      const expiresAt = Date.now() + (data.expires_in - 300) * 1000;
      MailGraphService.tokenCache = { token: data.access_token, expiresAt };
      log.info("Graph mail: access token acquired and cached");

      return data.access_token;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log.error(`Graph mail: access token request failed: ${message}`);
      throw new Error(`Failed to get Graph token: ${message}`);
    }
  }

  async sendMail(
    to: string | string[],
    subject: string,
    body: string,
    html: boolean = true,
    settingData?: Record<string, unknown>,
    cc?: string | string[],
    bcc?: string | string[],
  ): Promise<{ messageId: string }> {
    const log = logger();

    try {
      const { sender } = await this.loadGraphConfig(settingData);
      if (!sender) {
        throw new Error("Graph sender email not configured (graph_sender)");
      }

      const token = await this.getToken(settingData);

      const toRecipients = normalizeEmails(to);
      const ccRecipients = cc ? normalizeEmails(cc) : [];
      const bccRecipients = bcc ? normalizeEmails(bcc) : [];

      if (toRecipients.length === 0) {
        throw new Error("At least one recipient is required");
      }

      log.info(
        `Graph mail: sending message from ${sender} to ${toRecipients.length} recipient(s), cc=${ccRecipients.length}, bcc=${bccRecipients.length}, contentType=${html ? "HTML" : "Text"}`,
      );

      const mailBody: GraphMailBody = { contentType: html ? "HTML" : "Text", content: body };
      const message: GraphMailMessage = {
        subject,
        body: mailBody,
        toRecipients: toGraphRecipients(toRecipients),
      };
      if (ccRecipients.length > 0) {
        message.ccRecipients = toGraphRecipients(ccRecipients);
      }
      if (bccRecipients.length > 0) {
        message.bccRecipients = toGraphRecipients(bccRecipients);
      }
      const mailRequest: GraphSendMailRequest = { message, saveToSentItems: true };

      const senderPath = encodeURIComponent(sender);
      const sendUrl = `https://graph.microsoft.com/v1.0/users/${senderPath}/sendMail`;
      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };
      const requestBody = JSON.stringify(mailRequest);
      const request = { method: "POST", headers, body: requestBody };
      const response = await fetch(sendUrl, request);

      if (response.status !== 202) {
        const errorText = await response.text();
        throw new Error(`sendMail failed [${response.status}]: ${errorText}`);
      }

      log.info(`Graph mail: message accepted by Microsoft Graph for ${toRecipients.length} recipient(s)`);

      const messageId = buildMessageId();
      return { messageId };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      log.error(`Failed to send mail via Graph: ${message}`);
      throw new Error(`MAIL_GRAPH_FAILED: ${message}`);
    }
  }

  async isConfigured(settingData?: Record<string, unknown>): Promise<boolean> {
    try {
      const { tenantId, clientId, clientSecret, sender } = await this.loadGraphConfig(settingData);
      return !!(tenantId && clientId && clientSecret && sender);
    } catch {
      return false;
    }
  }
}
