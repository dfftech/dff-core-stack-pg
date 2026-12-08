import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { LISTED_SUCCESSFULLY, SAVED_SUCCESSFULLY } from "shared-lib-pg";
import { EnquiryDto, type EnquiryGetQuery, type EnquiryIdParams, type EnquirySaveDto, type EnquirySearchDto } from "./enquiry.dto.ts";
import type { EnquiryService } from "./enquiry.service.ts";

const RETRIEVED_SUCCESSFULLY = "RETRIEVED_SUCCESSFULLY";

export class EnquiryController {
  private readonly service: EnquiryService;

  constructor(service: EnquiryService) {
    this.service = service;
  }

  async SaveEnquiry(context: { body: EnquirySaveDto }): Promise<ResponseType> {
    const data = await this.service.SaveService(context.body);
    return { data, status: SAVED_SUCCESSFULLY };
  }

  async SearchEnquiries(context: { body: EnquirySearchDto }): Promise<ResponseType> {
    const page = await this.service.SearchService(context.body);
    return { ...page, status: LISTED_SUCCESSFULLY };
  }

  async EntityByIdEnquiry(context: { params: EnquiryIdParams }): Promise<ResponseType> {
    const data = await this.service.EntityByIdService(context.params.id);
    return { data };
  }

  async GetEnquiry(context: { query: EnquiryGetQuery }): Promise<ResponseType> {
    const data = await this.service.GetService(context.query.type);
    return { data, status: RETRIEVED_SUCCESSFULLY };
  }

  register(app: Elysia): void {
    const saveEnquiry = this.SaveEnquiry.bind(this);
    const searchEnquiries = this.SearchEnquiries.bind(this);
    const entityByIdEnquiry = this.EntityByIdEnquiry.bind(this);
    const getEnquiry = this.GetEnquiry.bind(this);
    const saveOptions = { body: EnquiryDto.SaveSchema };
    const searchOptions = { body: EnquiryDto.SearchSchema };
    const entityOptions = { params: EnquiryDto.IdParamsSchema };
    const getOptions = { query: EnquiryDto.GetQuerySchema };
    app.post("/enquiry-save", saveOptions, saveEnquiry);
    app.post("/enquiry-search", searchOptions, searchEnquiries);
    app.get("/enquiry-entity/:id", entityOptions, entityByIdEnquiry);
    app.get("/enquiry-get", getOptions, getEnquiry);
  }
}
