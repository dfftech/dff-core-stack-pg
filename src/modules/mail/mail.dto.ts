import { t } from "elysia";
import type { Static } from "shared-lib-pg";

export class MailDto {
  static readonly AttachmentSchema = t.Object({
    path: t.String(),
    cid: t.Optional(t.String()),
    filename: t.Optional(t.String()),
  });

  static readonly SendSchema = t.Object({
    templateId: t.String(),
    lang: t.Optional(t.String()),
    data: t.Optional(t.Record(t.String(), t.Any())),
    to: t.String(),
    subject: t.Optional(t.String()),
    attachments: t.Optional(t.Array(MailDto.AttachmentSchema)),
  });
}

export type MailAttachmentDto = Static<typeof MailDto.AttachmentSchema>;

export type MailSendDto = Static<typeof MailDto.SendSchema>;
