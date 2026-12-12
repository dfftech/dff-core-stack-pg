import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import type { UtilService } from "./util.service.ts";

export class UtilController {
  private readonly service: UtilService;

  constructor(service: UtilService) {
    this.service = service;
  }

  async CompanyDetails(): Promise<ResponseType> {
    const data = await this.service.CompanyDetailsService();
    return { data };
  }

  register(app: Elysia): void {
    const companyDetails = this.CompanyDetails.bind(this);
    app.get("/company-details", companyDetails);
  }
}
