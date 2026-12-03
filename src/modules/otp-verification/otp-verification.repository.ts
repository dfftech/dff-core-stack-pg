import { and, count, eq, ilike, sql, type SQL } from "drizzle-orm";
import { DrizzleRepository, type Database, type ITransaction } from "shared-lib-pg";
import type { OtpVerificationSearchDto } from "./otp-verification.dto.ts";
import { otpVerificationEntity, type OtpVerificationEntity } from "./otp-verification.entity.ts";

export class OtpVerificationRepository extends DrizzleRepository<typeof otpVerificationEntity> {
  constructor(database: Database) {
    super(database, otpVerificationEntity);
  }

  async Save(entity: OtpVerificationEntity, isUpdate: boolean, transaction?: ITransaction): Promise<OtpVerificationEntity> {
    if (isUpdate) {
      await this.Update(entity, transaction);
      return entity;
    }
    const inserted = await this.Create(entity, transaction);
    return inserted ?? entity;
  }

  async Update(entity: OtpVerificationEntity, transaction?: ITransaction): Promise<void> {
    const db = this.Db(transaction);
    const idMatch = eq(otpVerificationEntity.id, entity.id);
    await db.update(otpVerificationEntity).set(entity).where(idMatch);
  }

  SearchWhere(input: OtpVerificationSearchDto): SQL | undefined {
    const parts: SQL[] = [];
    if (input.searchTerm) {
      const pattern = `%${input.searchTerm}%`;
      const match = ilike(otpVerificationEntity.uid, pattern);
      parts.push(match);
    }
    if (input.filters) {
      try {
        const f = JSON.parse(input.filters) as Record<string, string | boolean>;
        if (f.uid) {
          const uid = String(f.uid);
          const match = eq(otpVerificationEntity.uid, uid);
          parts.push(match);
        }
        if (f.isVerified !== undefined) {
          const isVerified = f.isVerified === true || f.isVerified === "true";
          const match = eq(otpVerificationEntity.is_verified, isVerified);
          parts.push(match);
        }
      } catch {}
    }
    return parts.length ? and(...parts) : undefined;
  }

  async Search(
    input: OtpVerificationSearchDto,
    limit: number,
    skip: number,
    transaction?: ITransaction,
  ): Promise<{ rows: Record<string, unknown>[]; total: number }> {
    const db = this.Db(transaction);
    const table = otpVerificationEntity;
    const where = this.SearchWhere(input);
    const columns = {
      id: table.id,
      uid: table.uid,
      is_verified: table.is_verified,
      created_at: table.created_at,
      updated_at: table.updated_at,
    };
    const orderBy = sql`${table.created_at} DESC`;
    const total = count();
    const totalSelect = { value: total };
    const rowsQuery = db.select(columns).from(table).where(where).orderBy(orderBy).limit(limit).offset(skip);
    const totalQuery = db.select(totalSelect).from(table).where(where);
    const queries = [rowsQuery, totalQuery] as const;
    const [rows, totalRow] = await Promise.all(queries);
    const totalValue = totalRow[0]?.value ?? 0;
    return { rows, total: Number(totalValue) };
  }
}
