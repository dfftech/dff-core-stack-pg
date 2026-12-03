import { toEntityMapper, toViewMapper } from "shared-lib-pg";
import type { OtpVerificationView } from "./otp-verification.dto.ts";
import type { OtpVerificationEntity } from "./otp-verification.entity.ts";

export type OtpVerificationValues = {
  id: string;
  uid: string;
  otp: string;
  isVerified: boolean;
};

export class OtpVerificationMapper {

  static FromValues(values: OtpVerificationValues): OtpVerificationEntity {
    return toEntityMapper(values) as OtpVerificationEntity;
  }

  static ToView(entity: OtpVerificationEntity): OtpVerificationView {
    return toViewMapper(entity) as OtpVerificationView;
  }

  static ToPublicView(entity: OtpVerificationEntity): Record<string, unknown> {
    const view = toViewMapper(entity) as Record<string, unknown>;
    delete view.otp;
    return view;
  }

  static ToViewList(rows: Record<string, unknown>[]): Record<string, unknown>[] {
    const views: Record<string, unknown>[] = [];
    for (const row of rows) {
      const view = toViewMapper(row) as Record<string, unknown>;
      views.push(view);
    }
    return views;
  }
}
