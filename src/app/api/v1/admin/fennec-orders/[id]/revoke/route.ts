import { NextResponse } from "next/server";

import { requireAdminApiAccess } from "@/infrastructure/auth/require-admin-api-access";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { apiCatchResponse } from "@/shared/utils/api-error";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requireAdminApiAccess();
    if (access.response) {
      return access.response;
    }

    const { id: orderId } = await context.params;
    if (!orderId) {
      return NextResponse.json({ error: "Sipariş seçilmedi." }, { status: 400 });
    }

    const serviceClient = createServiceRoleClient();
    const { error } = await serviceClient.rpc("revoke_fennec_kit_access", {
      p_order_id: orderId,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ data: { ok: true } });
  } catch (error) {
    return apiCatchResponse(error, "Erişim kapatılamadı.", {
      logLabel: "[admin fennec-orders revoke]",
      status: 500,
    });
  }
}
