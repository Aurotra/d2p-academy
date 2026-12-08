import type { FennecKitOrder } from "@/core/domain/fennec-order";

export interface AdminFennecOrderDto {
  order: FennecKitOrder;
  buyerName: string | null;
  buyerEmail: string | null;
  studentName: string | null;
  studentUsername: string | null;
  kitLabel: string;
}
