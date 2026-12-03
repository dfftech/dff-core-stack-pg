import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import { asParams } from "../../shared/query-helper.ts";
import { QueryReportDto, type QueryReportIdParams, type QueryReportQuery } from "./query-report.dto.ts";
import type { QueryReportService } from "./query-report.service.ts";

const REPORT_SUCCESSFULLY = "REPORT_SUCCESSFULLY";

export class QueryReportController {
  private readonly service: QueryReportService;

  constructor(service: QueryReportService) {
    this.service = service;
  }

  async QueryReport(context: { params: QueryReportIdParams; query: QueryReportQuery }): Promise<ResponseType> {
    const request = { id: context.params.id, query: context.query.query };
    const paramObj = asParams(request);
    const { data, queryId } = await this.service.ReportService(request.id, paramObj);
    return { data, status: REPORT_SUCCESSFULLY, meta: { requestId: queryId } };
  }

  register(app: Elysia): void {
    const queryReport = this.QueryReport.bind(this);
    const reportOptions = { params: QueryReportDto.IdParamsSchema, query: QueryReportDto.QuerySchema };
    app.get("/query-report/:id", reportOptions, queryReport);
  }
}
