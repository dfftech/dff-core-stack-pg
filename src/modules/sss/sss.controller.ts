import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LOADED_SUCCESSFULLY } from "shared-lib-pg";
import { SssDto, type SssUrlRequest } from "./sss.dto.ts";
import type { SssService } from "./sss.service.ts";

export class SssController {
  private readonly service: SssService;

  constructor(service: SssService) {
    this.service = service;
  }

  async SssUrl(context: { query: SssUrlRequest }): Promise<ResponseType> {
    const data = await this.service.UrlService(context.query);
    return { data, status: LOADED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const sssUrl = this.SssUrl.bind(this);
    const urlOptions = { query: SssDto.UrlQuerySchema };
    app.get("/sss-url", urlOptions, sssUrl);
  }
}
