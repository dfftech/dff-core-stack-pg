import { and, desc, eq, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { UploadFileSearchRequest } from "./upload-file.dto.ts";
import { uploadFileEntity, type NewUploadFile, type UploadFileEntity } from "./upload-file.entity.ts";

export class UploadFileRepository extends DrizzleRepository<typeof uploadFileEntity> {
  constructor(database: Database) {
    super(database, uploadFileEntity);
  }

  async Insert(values: NewUploadFile, transaction?: ITransaction): Promise<void> {
    const db = this.Db(transaction);
    await db.insert(uploadFileEntity).values(values);
  }

  async Update(id: string, values: Partial<UploadFileEntity>, transaction?: ITransaction): Promise<void> {
    const db = this.Db(transaction);
    const idMatch = eq(uploadFileEntity.id, id);
    await db.update(uploadFileEntity).set(values).where(idMatch);
  }

  async Delete(id: string, transaction?: ITransaction): Promise<void> {
    const db = this.Db(transaction);
    const idMatch = eq(uploadFileEntity.id, id);
    await db.delete(uploadFileEntity).where(idMatch);
  }

  SearchWhere(input: UploadFileSearchRequest): SQL | undefined {
    const table = uploadFileEntity;
    const conds: SQL[] = [];
    if (input.provider) {
      const provider = input.provider.trim();
      const match = eq(table.provider, provider);
      conds.push(match);
    }
    if (input.type) {
      const type = input.type.trim();
      const match = eq(table.type, type);
      conds.push(match);
    }
    if (input.status) {
      const status = input.status.trim();
      const match = eq(table.status, status);
      conds.push(match);
    }
    if (input.active !== undefined) {
      const match = eq(table.active, input.active);
      conds.push(match);
    }
    return conds.length > 0 ? and(...conds) : undefined;
  }

  async Search(
    input: UploadFileSearchRequest,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<UploadFileEntity[]> {
    const db = this.Db(transaction);
    const table = uploadFileEntity;
    const whereCond = this.SearchWhere(input);
    const orderBy = desc(table.created_at);
    return db.select().from(table).where(whereCond).orderBy(orderBy).limit(limit).offset(skip);
  }
}
