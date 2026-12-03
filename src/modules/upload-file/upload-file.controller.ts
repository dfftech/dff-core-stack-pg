import type { ResponseType } from "dff-util";
import type { Elysia } from "elysia";
import {
  UploadFileDto,
  type UploadFileDeleteDto,
  type UploadFileIdParams,
  type UploadFileSaveDto,
  type UploadFileSearchRequest,
  type UploadFileStatusDto,
} from "./upload-file.dto.ts";
import type { UploadFileService } from "./upload-file.service.ts";

export class UploadFileController {
  private readonly service: UploadFileService;

  constructor(service: UploadFileService) {
    this.service = service;
  }

  async SaveUploadFile(context: { body: UploadFileSaveDto }): Promise<ResponseType> {
    return this.service.SaveService(context.body);
  }

  async EntityByIdUploadFile(context: { params: UploadFileIdParams }): Promise<ResponseType> {
    return this.service.EntityByIdService(context.params.id);
  }

  async DeleteUploadFile(context: { body: UploadFileDeleteDto }): Promise<ResponseType> {
    return this.service.DeleteService(context.body.id);
  }

  async SearchUploadFileEntities(context: { body: UploadFileSearchRequest }): Promise<ResponseType> {
    return this.service.SearchEntitiesService(context.body);
  }

  async UpdateUploadFileStatus(context: { body: UploadFileStatusDto }): Promise<ResponseType> {
    const body = context.body;
    return this.service.UpdateStatusService(body.id, body.status, body.summary, body.errorSummary);
  }

  register(app: Elysia): void {
    const saveUploadFile = this.SaveUploadFile.bind(this);
    const entityByIdUploadFile = this.EntityByIdUploadFile.bind(this);
    const deleteUploadFile = this.DeleteUploadFile.bind(this);
    const searchUploadFileEntities = this.SearchUploadFileEntities.bind(this);
    const updateUploadFileStatus = this.UpdateUploadFileStatus.bind(this);
    const saveOptions = { body: UploadFileDto.SaveSchema };
    const entityOptions = { params: UploadFileDto.IdParamsSchema };
    const deleteOptions = { body: UploadFileDto.DeleteSchema };
    const searchOptions = { body: UploadFileDto.SearchSchema };
    const statusOptions = { body: UploadFileDto.StatusSchema };
    app.post("/upload-file-save", saveOptions, saveUploadFile);
    app.get("/upload-file-entity/:id", entityOptions, entityByIdUploadFile);
    app.post("/upload-file-delete", deleteOptions, deleteUploadFile);
    app.post("/upload-file-search", searchOptions, searchUploadFileEntities);
    app.post("/upload-file-status", statusOptions, updateUploadFileStatus);
  }
}
