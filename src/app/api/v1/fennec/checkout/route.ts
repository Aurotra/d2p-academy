import { NextResponse } from "next/server";

import { startFennecCheckout } from "@/infrastructure/fennec/start-fennec-checkout";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { getClientIp } from "@/lib/utils/request-ip";
import { apiCatchResponse } from "@/shared/utils/api-error";

interface CheckoutBody {
  studentId?: string;
  kitVariant?: string;
  shippingRecipientName?: string;
  shippingPhone?: string;
  shippingCity?: string;
  shippingDistrict?: string;
  shippingAddress?: string;
  shippingPostalCode?: string;
  billingFullName?: string;
  billingAddress?: string;
  billingTcNo?: string;
  distanceSalesAccepted?: boolean;
  preInformationAccepted?: boolean;
  kvkkAccepted?: boolean;
}

export async function POST(request: Request) {
  try {
    const sessionClient = await createSupabaseServerClient();
    if (!sessionClient) {
      return NextResponse.json({ error: "Sunucu yapılandırması eksik." }, { status: 500 });
    }

    const {
      data: { user },
    } = await sessionClient.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Satın alma için veli hesabıyla giriş yapmalısınız.", code: "AUTH_REQUIRED" },
        { status: 401 },
      );
    }

    await sessionClient.rpc("ensure_user_profile");

    const serviceClient = createServiceRoleClient();
    const { data: buyerProfile } = await serviceClient
      .from("profiles")
      .select("id, full_name, email, role")
      .eq("id", user.id)
      .maybeSingle();

    if (!buyerProfile || (buyerProfile.role !== "parent" && buyerProfile.role !== "admin")) {
      return NextResponse.json(
        { error: "Fennec Duko kiti yalnızca veli hesabıyla satın alınabilir." },
        { status: 403 },
      );
    }

    const body = (await request.json()) as CheckoutBody;
    const studentId = body.studentId?.trim() ?? "";
    if (!studentId) {
      return NextResponse.json({ error: "Öğrenci seçilmedi." }, { status: 400 });
    }

    const checkout = await startFennecCheckout({
      serviceClient,
      buyerId: user.id,
      buyerEmail: buyerProfile.email ?? user.email ?? "veli@d2p.com.tr",
      buyerName: buyerProfile.full_name ?? "",
      studentId,
      kitVariant: body.kitVariant ?? "standard",
      shippingRecipientName: body.shippingRecipientName ?? "",
      shippingPhone: body.shippingPhone ?? "",
      shippingCity: body.shippingCity ?? "",
      shippingDistrict: body.shippingDistrict,
      shippingAddress: body.shippingAddress ?? "",
      shippingPostalCode: body.shippingPostalCode,
      billingFullName: body.billingFullName ?? "",
      billingAddress: body.billingAddress ?? "",
      billingTcNo: body.billingTcNo,
      distanceSalesAccepted: Boolean(body.distanceSalesAccepted),
      preInformationAccepted: Boolean(body.preInformationAccepted),
      kvkkAccepted: Boolean(body.kvkkAccepted),
      buyerIp: getClientIp(request) ?? "85.34.78.112",
    });

    return NextResponse.json({ data: checkout }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ödeme başlatılamadı.";
    if (
      message.includes("zorunlu") ||
      message.includes("bulunamadı") ||
      message.includes("bağlı değil") ||
      message.includes("aktif Fennec") ||
      message.includes("Geçersiz") ||
      message.includes("kimlik")
    ) {
      return NextResponse.json({ error: message }, { status: 400 });
    }
    return apiCatchResponse(error, "Ödeme başlatılamadı.", {
      logLabel: "[fennec checkout]",
      status: 502,
    });
  }
}
