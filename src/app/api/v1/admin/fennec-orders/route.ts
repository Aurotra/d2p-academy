import { NextResponse } from "next/server";

import {
  isFennecPaymentStatus,
  isFennecShippingStatus,
} from "@/core/domain/fennec-order";
import { requireAdminApiAccess } from "@/infrastructure/auth/require-admin-api-access";
import type { AdminFennecOrderDto } from "@/infrastructure/fennec/admin-fennec-order";
import {
  mapFennecKitOrderRow,
  type FennecKitOrderRow,
} from "@/infrastructure/fennec/map-fennec-order";
import { FENNEC_KIT_VARIANTS } from "@/shared/constants/fennec-academy";
import { apiCatchResponse } from "@/shared/utils/api-error";

export async function GET(request: Request) {
  try {
    const access = await requireAdminApiAccess();
    if (access.response) {
      return access.response;
    }

    const url = new URL(request.url);
    const paymentStatus = url.searchParams.get("paymentStatus")?.trim() ?? "";
    const q = url.searchParams.get("q")?.trim() ?? "";

    let query = access.client
      .from("fennec_kit_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    if (paymentStatus && isFennecPaymentStatus(paymentStatus)) {
      query = query.eq("payment_status", paymentStatus);
    }

    if (q) {
      query = query.or(
        `order_number.ilike.%${q}%,shipping_recipient_name.ilike.%${q}%,shipping_phone.ilike.%${q}%,cargo_tracking_code.ilike.%${q}%`,
      );
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const rows = (data ?? []) as FennecKitOrderRow[];
    const profileIds = [
      ...new Set(rows.flatMap((row) => [row.buyer_id, row.student_id])),
    ];
    const { data: profiles } = profileIds.length
      ? await access.client
          .from("profiles")
          .select("id, full_name, email, username")
          .in("id", profileIds)
      : { data: [] as Array<{ id: string; full_name: string | null; email: string | null; username: string | null }> };
    const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

    const payload: AdminFennecOrderDto[] = rows.map((row) => {
      const order = mapFennecKitOrderRow(row);
      const buyer = profileMap.get(row.buyer_id);
      const student = profileMap.get(row.student_id);
      return {
        order,
        buyerName: buyer?.full_name ?? null,
        buyerEmail: buyer?.email ?? null,
        studentName: student?.full_name ?? null,
        studentUsername: student?.username ?? null,
        kitLabel: FENNEC_KIT_VARIANTS[order.kitVariant].label,
      };
    });

    return NextResponse.json({ data: payload });
  } catch (error) {
    return apiCatchResponse(error, "FNK siparişleri yüklenemedi.", {
      logLabel: "[admin fennec-orders GET]",
      status: 500,
    });
  }
}

interface PatchBody {
  orderId?: string;
  shippingStatus?: string;
  cargoCompany?: string | null;
  cargoTrackingCode?: string | null;
  adminNote?: string | null;
}

export async function PATCH(request: Request) {
  try {
    const access = await requireAdminApiAccess();
    if (access.response) {
      return access.response;
    }

    const body = (await request.json()) as PatchBody;
    const orderId = body.orderId?.trim() ?? "";
    if (!orderId) {
      return NextResponse.json({ error: "Sipariş seçilmedi." }, { status: 400 });
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (body.shippingStatus != null) {
      if (!isFennecShippingStatus(body.shippingStatus)) {
        return NextResponse.json({ error: "Geçersiz kargo durumu." }, { status: 400 });
      }
      updates.shipping_status = body.shippingStatus;
      if (body.shippingStatus === "shipped") {
        updates.shipped_at = new Date().toISOString();
      }
      if (body.shippingStatus === "delivered") {
        updates.delivered_at = new Date().toISOString();
      }
    }

    if (body.cargoCompany !== undefined) {
      updates.cargo_company = body.cargoCompany?.trim() || null;
    }
    if (body.cargoTrackingCode !== undefined) {
      updates.cargo_tracking_code = body.cargoTrackingCode?.trim() || null;
    }
    if (body.adminNote !== undefined) {
      updates.admin_note = body.adminNote?.trim() || null;
    }

    const { data, error } = await access.client
      .from("fennec_kit_orders")
      .update(updates)
      .eq("id", orderId)
      .select("*")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Sipariş bulunamadı." }, { status: 404 });
    }

    const row = data as FennecKitOrderRow;
    const order = mapFennecKitOrderRow(row);
    const { data: profiles } = await access.client
      .from("profiles")
      .select("id, full_name, email, username")
      .in("id", [row.buyer_id, row.student_id]);
    const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
    const buyer = profileMap.get(row.buyer_id);
    const student = profileMap.get(row.student_id);

    return NextResponse.json({
      data: {
        order,
        buyerName: buyer?.full_name ?? null,
        buyerEmail: buyer?.email ?? null,
        studentName: student?.full_name ?? null,
        studentUsername: student?.username ?? null,
        kitLabel: FENNEC_KIT_VARIANTS[order.kitVariant].label,
      } satisfies AdminFennecOrderDto,
    });
  } catch (error) {
    return apiCatchResponse(error, "Sipariş güncellenemedi.", {
      logLabel: "[admin fennec-orders PATCH]",
      status: 500,
    });
  }
}
