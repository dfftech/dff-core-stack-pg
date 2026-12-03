import { CallHbs, type RequestBodyType } from "dff-util";
import { AppError, logger } from "shared-lib-pg";
import type { TemplateService } from "../template/template.service.ts";
import type { MailSendDto } from "./mail.dto.ts";
import type { MailHelper } from "./mail.helper.ts";

export class MailService {
  private readonly templateService: TemplateService;

  private readonly mailHelper: MailHelper;

  constructor(templateService: TemplateService, mailHelper: MailHelper) {
    this.templateService = templateService;
    this.mailHelper = mailHelper;
  }

  async SendService(input: MailSendDto) {
    const log = logger();
    try {
      if (!input.templateId || !input.to) {
        throw new AppError("INVALID_DATA");
      }

      const row = await this.templateService.FindByNameLangService(input.templateId, input.lang);
      if (!row?.content) throw new AppError("INVALID_DATA");

      const context = { data: input.data ?? {} } as RequestBodyType;
      const markdown = await CallHbs(row.content, context);
      const rendered = Array.isArray(markdown) ? markdown.join("") : String(markdown);
      const rawSubject = input.subject || row.subject || "";
      let subject = rawSubject.trim();
      if (subject.includes("{{")) {
        const sub = await CallHbs(subject, context);
        subject = Array.isArray(sub) ? sub.join("") : String(sub);
      }
      if (!subject) throw new AppError("INVALID_DATA");

      const attachments = input.attachments ?? [];
      const result = await this.mailHelper.SendMail(input.to, subject, rendered, attachments);
      log.info(`Sent mail to ${input.to} using template ${row.id}`);
      return result;
    } catch (error) {
      log.error(`Failed to send mail: ${error}`);
      const message = error instanceof Error ? error.message : String(error);
      if (message === "MAIL_NOT_CONFIGURED") throw new AppError(message);
      throw error;
    }
  }
}
