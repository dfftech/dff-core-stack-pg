import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { MailDto, type MailSendDto } from "./mail.dto.ts";
import type { MailService } from "./mail.service.ts";

const EMAIL_SENT_SUCCESSFULLY = "EMAIL_SENT_SUCCESSFULLY";

export class MailController {
  private readonly service: MailService;

  constructor(service: MailService) {
    this.service = service;
  }

  async SendMail(context: { body: MailSendDto }): Promise<ResponseType> {
    const data = await this.service.SendService(context.body);
    return { data, status: EMAIL_SENT_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const sendMail = this.SendMail.bind(this);
    const sendOptions = { body: MailDto.SendSchema };
    app.post("/mail-send", sendOptions, sendMail);
  }
}
