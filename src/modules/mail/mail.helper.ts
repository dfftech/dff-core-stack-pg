import { marked } from "marked";
import { createTransport, type Transporter } from "nodemailer";
import { logger } from "shared-lib-pg";
import { serviceConfig } from "../../config.ts";
import { SETTING_SMTP, settingNumber, settingText } from "../../shared/app-settings.ts";
import type { AppSettingService } from "../app-setting/app-setting.service.ts";
import type { MailAttachmentDto } from "./mail.dto.ts";
import type { MailGraphService } from "./mail.graph.ts";

type MailAttachment = { href?: string; path?: string; cid?: string; filename?: string };

type SmtpConfig = {
  host: string;
  port: number;
  user: string;
  pass: string;
  service: string;
  secure: boolean;
  from: string;
};

function toMailAttachment(item: MailAttachmentDto): MailAttachment {
  const isUrl = item.path.startsWith("http://") || item.path.startsWith("https://");
  const source = isUrl ? { href: item.path } : { path: item.path };
  return {
    ...source,
    ...(item.cid ? { cid: item.cid } : {}),
    ...(item.filename ? { filename: item.filename } : {}),
  };
}

export class MailHelper {
  private readonly appSettingService: AppSettingService;

  private readonly graphService: MailGraphService;

  constructor(appSettingService: AppSettingService, graphService: MailGraphService) {
    this.appSettingService = appSettingService;
    this.graphService = graphService;
  }

  static LoadSmtp(data: Record<string, unknown>): SmtpConfig {
    const mail = serviceConfig.mail;
    const user = settingText(data, "username") || mail.user || "";
    const pass = settingText(data, "password") || mail.pass || "";
    const host = settingText(data, "host") || mail.host || "";
    const service = settingText(data, "service") || mail.service || "";
    const fromEmail = settingText(data, "from_email") || mail.fromEmail || user;
    const fromName = settingText(data, "from_name") || mail.fromName || "No Reply";
    const encryptionText = settingText(data, "encryption") || mail.encryption || "";
    const encryption = encryptionText.toLowerCase();
    const port = settingNumber(data, "port", Number(mail.port) || 587);
    const secure = data.secure === true || mail.secure === "true" || encryption === "ssl" || port === 465;
    const from = fromName ? `"${fromName}" <${fromEmail}>` : fromEmail;
    return { host, port, user, pass, service, secure, from };
  }

  static CreateTransport(data: Record<string, unknown>): { transporter: Transporter; from: string } {
    const smtp = MailHelper.LoadSmtp(data);
    if (!smtp.user || !smtp.pass || !smtp.from) {
      throw new Error("MAIL_NOT_CONFIGURED");
    }
    const auth = { user: smtp.user, pass: smtp.pass };
    const hostOptions = { host: smtp.host, port: smtp.port, secure: smtp.secure, auth };
    const serviceOptions = { service: smtp.service || "outlook", auth };
    const transporter = smtp.host ? createTransport(hostOptions) : createTransport(serviceOptions);
    return { transporter, from: smtp.from };
  }

  async SendMail(to: string, subject: string, markdown: string, attachments: MailAttachmentDto[] = []) {
    const log = logger();

    const settingData = await this.appSettingService.DataByIdService(SETTING_SMTP);

    const { service } = MailHelper.LoadSmtp(settingData);
    const html = await marked.parse(markdown);
    if (service.toLowerCase() === "graph") {
      const sender = settingText(settingData, "graph_sender") || serviceConfig.mailGraph.sender || "";
      log.info(`Mail: sending via Graph from ${sender} to ${to}`);
      return this.graphService.sendMail(to, subject, html, true, settingData);
    }

    const { transporter, from } = MailHelper.CreateTransport(settingData);
    log.info(`Mail: sending via SMTP from ${from} to ${to}`);
    const mailAttachments: MailAttachment[] = [];
    for (const item of attachments) {
      const attachment = toMailAttachment(item);
      mailAttachments.push(attachment);
    }
    const message = { from, to, subject, html: html, attachments: mailAttachments };
    const info = await transporter.sendMail(message);
    return { messageId: info.messageId };
  }
}
