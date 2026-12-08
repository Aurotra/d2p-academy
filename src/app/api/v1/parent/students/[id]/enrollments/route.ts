import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";

import {
  CapacityFullError,
  tryReserveCapacityAndEnroll,
} from "@/infrastructure/enrollments/try-reserve-capacity-and-enroll";
import {
  requiresIyzicoCheckout,
  resolveEventPaymentMode,
} from "@/infrastructure/events/event-payment-mode";
import { CouponValidationError } from "@/core/domain/coupon";
import { validateCouponForAmount } from "@/infrastructure/coupons/coupon-repository";
import { recordSuccessfulCouponRedemption } from "@/infrastructure/coupons/record-coupon-redemption";
import { startPaidEnrollmentCheckout } from "@/infrastructure/payments/start-paid-enrollment-checkout";
import { scheduleAdminParentEnrollmentNotify } from "@/infrastructure/email/notify-admin-parent-enrollment";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import {
  isProfileComplete,
  PROFILE_INCOMPLETE_SAVE_BLOCKED_MESSAGE,
  profileProgressOptions,
} from "@/lib/utils/progress";
import { getEventEnrollmentBlockReason } from "@/shared/utils/event-enrollment-window";
import { isValidTurkishNationalId, normalizeTurkishNationalId } from "@/shared/utils/turkish-national-id";

const schema = z.object({
  eventId: z.string().uuid(),
  couponCode: z.string().min(1).max(64).optional(),
  nationalId: z.string().max(20).optional(),
});

const NATIONAL_ID_REQUIRED_MESSAGE =
  "Fatura için veliye ait geçerli bir T.C. kimlik numarası girin.";

async function cancelParentSelfEnrollment(
  serviceClient: ReturnType<typeof createServiceRoleClient>,
  parentUserId: string,
  eventId: string,
) {
  const { data: existing } = await serviceClient
    .from("enrollments")
    .select("id")
    .eq("user_id", parentUserId)
    .eq("event_id", eventId)
    .neq("status", "cancelled")
    .maybeSingle();

  if (!existing?.id) {
    return;
  }

  // Do not silently cancel a paid seat — refund flow is not implemented yet.
  const { data: paid } = await serviceClient
    .from("payments")
    .select("id")
    .eq("enrollment_id", existing.id)
    .eq("status", "paid")
    .limit(1)
    .maybeSingle();

  if (paid) {
    console.warn(
      "[parent enroll] skipped cancelling parent self-enrollment with paid payment",
      { enrollmentId: existing.id, eventId, parentUserId },
    );
    return;
  }

  await serviceClient
    .from("enrollments")
    .update({ status: "cancelled" })
    .eq("id", existing.id)
    .neq("status", "cancelled");
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: studentId } = await params;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Sunucu yapılandırması eksik." }, { status: 500 });
  }

  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const json = await request.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz etkinlik bilgisi." }, { status: 400 });
  }

  const eventId = parsed.data.eventId;
  const couponCodeRaw = parsed.data.couponCode?.trim() || null;
  const payerNationalId = parsed.data.nationalId
    ? normalizeTurkishNationalId(parsed.data.nationalId)
    : null;

  const { data: child, error: lookupError } = await supabase
    .from("profiles")
    .select(
      "id, full_name, username, gender, grade_level, school_name, city_district, experience_data, interests, motivation_data, profile_avatar_url, parent_phone, parent_id",
    )
    .eq("id", studentId)
    .eq("parent_id", auth.user.id)
    .eq("role", "student")
    .not("username", "is", null)
    .maybeSingle();

  if (lookupError) {
    console.error("[parent enroll lookup]", lookupError.message);
    return NextResponse.json({ error: "Bir hata oluştu." }, { status: 500 });
  }
  if (!child) {
    return NextResponse.json({ error: "Öğrenci bulunamadı." }, { status: 404 });
  }

  if (
    !isProfileComplete(
      {
        full_name: child.full_name,
        gender: child.gender,
        grade_level: child.grade_level,
        school_name: child.school_name,
        city_district: child.city_district,
        experience_data: child.experience_data as { coding_experience?: string } | null,
        interests: child.interests,
        motivation_data: child.motivation_data as { hedef?: string; beklenti?: number } | null,
        profile_avatar_url: child.profile_avatar_url,
        parent_phone: child.parent_phone,
      },
      profileProgressOptions(child),
    )
  ) {
    return NextResponse.json(
      { error: PROFILE_INCOMPLETE_SAVE_BLOCKED_MESSAGE, code: "PROFILE_INCOMPLETE" },
      { status: 400 },
    );
  }

  let serviceClient;
  try {
    serviceClient = createServiceRoleClient();
  } catch {
    return NextResponse.json(
      { error: "Sunucu yapılandırması eksik (service role)." },
      { status: 500 },
    );
  }

  const { data: event, error: eventError } = await serviceClient
    .from("events")
    .select("id, title, status, end_at, is_paid, payment_mode, price_try_cents, is_hybrid_kit_shadow")
    .eq("id", eventId)
    .maybeSingle();

  if (eventError || !event) {
    return NextResponse.json({ error: "Etkinlik bulunamadı." }, { status: 404 });
  }

  if (event.is_hybrid_kit_shadow) {
    return NextResponse.json(
      { error: "Bu etkinliğe doğrudan kayıt açılamaz." },
      { status: 400 },
    );
  }

  const enrollmentBlock = getEventEnrollmentBlockReason(event);
  if (enrollmentBlock) {
    return NextResponse.json({ error: enrollmentBlock }, { status: 400 });
  }

  const paymentMode = resolveEventPaymentMode({
    paymentMode: event.payment_mode,
    isPaid: event.is_paid,
  });
  const priceTryCents = event.price_try_cents ?? 0;

  if (requiresIyzicoCheckout(paymentMode)) {
    if (priceTryCents <= 0) {
      return NextResponse.json(
        { error: "Bu etkinlik için geçerli bir ücret tanımlı değil." },
        { status: 400 },
      );
    }

    let chargedTryCents = priceTryCents;
    let couponSnapshot: {
      couponId: string;
      code: string;
      originalAmountTryCents: number;
      discountTryCents: number;
    } | null = null;

    if (couponCodeRaw) {
      try {
        const quote = await validateCouponForAmount(serviceClient, {
          code: couponCodeRaw,
          baseAmountTryCents: priceTryCents,
        });
        chargedTryCents = quote.finalAmountTryCents;
        couponSnapshot = {
          couponId: quote.couponId,
          code: quote.code,
          originalAmountTryCents: quote.originalAmountTryCents,
          discountTryCents: quote.discountAmountTryCents,
        };
      } catch (couponError) {
        if (couponError instanceof CouponValidationError) {
          return NextResponse.json(
            { error: couponError.message, code: couponError.code },
            { status: 400 },
          );
        }
        throw couponError;
      }
    }

    const { data: payer } = await serviceClient
      .from("profiles")
      .select("full_name, email, parent_phone, city_district")
      .eq("id", auth.user.id)
      .maybeSingle();

    const payerEmail = payer?.email?.trim() || auth.user.email || "veli@d2p.com.tr";

    if (!payerNationalId || !isValidTurkishNationalId(payerNationalId)) {
      return NextResponse.json({ error: NATIONAL_ID_REQUIRED_MESSAGE }, { status: 400 });
    }

    await serviceClient
      .from("profiles")
      .update({ billing_national_id: payerNationalId })
      .eq("id", auth.user.id);

    // 100% coupon: register without card gateway; increment used_count now (payment confirmed).
    if (chargedTryCents === 0 && couponSnapshot) {
      try {
        const reserved = await tryReserveCapacityAndEnroll(serviceClient, {
          eventId,
          userId: studentId,
          targetStatus: "registered",
          enrollmentSource: "parent",
        });

        await cancelParentSelfEnrollment(serviceClient, auth.user.id, eventId);

        if (reserved.alreadyEnrolled) {
          return NextResponse.json({
            data: {
              enrollmentId: reserved.enrollmentId,
              alreadyEnrolled: true,
              eventTitle: event.title,
            },
          });
        }

        const { data: freePayment, error: freePaymentError } = await serviceClient
          .from("payments")
          .insert({
            enrollment_id: reserved.enrollmentId,
            event_id: eventId,
            payer_user_id: auth.user.id,
            student_user_id: studentId,
            amount_try_cents: 0,
            currency: "TRY",
            provider: "coupon",
            status: "paid",
            paid_at: new Date().toISOString(),
            coupon_id: couponSnapshot.couponId,
            coupon_code: couponSnapshot.code,
            original_amount_try_cents: couponSnapshot.originalAmountTryCents,
            discount_try_cents: couponSnapshot.discountTryCents,
            payer_national_id: payerNationalId,
          })
          .select("id")
          .single();

        if (freePaymentError || !freePayment) {
          console.error("[parent enroll free coupon payment]", freePaymentError?.message);
          return NextResponse.json(
            { error: "Ücretsiz kupon kaydı oluşturulamadı." },
            { status: 500 },
          );
        }

        try {
          await recordSuccessfulCouponRedemption(serviceClient, {
            couponId: couponSnapshot.couponId,
            paymentId: freePayment.id,
            originalAmountTryCents: couponSnapshot.originalAmountTryCents,
            discountAmountTryCents: couponSnapshot.discountTryCents,
            finalAmountTryCents: 0,
            customerEmail: payerEmail,
          });
        } catch (redemptionError) {
          console.error("[parent enroll free coupon redemption]", redemptionError);
        }

        scheduleAdminParentEnrollmentNotify(serviceClient, {
          enrollmentId: reserved.enrollmentId,
          paymentLabel: `Kupon (%100) — ${couponSnapshot.code}`,
          alreadyEnrolled: false,
        });

        return NextResponse.json(
          {
            data: {
              enrollmentId: reserved.enrollmentId,
              paymentId: freePayment.id,
              alreadyEnrolled: false,
              requiresPayment: false,
              eventTitle: event.title,
              studentName: child.full_name,
              amountTryCents: 0,
              originalAmountTryCents: couponSnapshot.originalAmountTryCents,
              discountTryCents: couponSnapshot.discountTryCents,
              couponCode: couponSnapshot.code,
              revived: reserved.revived,
            },
          },
          { status: reserved.revived ? 200 : 201 },
        );
      } catch (reserveError) {
        if (reserveError instanceof CapacityFullError) {
          return NextResponse.json({ error: reserveError.message }, { status: 409 });
        }
        console.error("[parent enroll free coupon]", reserveError);
        return NextResponse.json(
          {
            error:
              reserveError instanceof Error ? reserveError.message : "Kayıt oluşturulamadı.",
          },
          { status: 500 },
        );
      }
    }

    try {
      const checkout = await startPaidEnrollmentCheckout({
        serviceClient,
        request,
        studentId,
        studentName: child.full_name,
        eventId,
        eventTitle: event.title,
        priceTryCents: chargedTryCents,
        coupon: couponSnapshot,
        payerUserId: auth.user.id,
        payerFullName: payer?.full_name?.trim() || "Veli",
        payerEmail,
        payerPhone: payer?.parent_phone ?? child.parent_phone,
        payerCity: payer?.city_district,
        payerNationalId,
      });

      await cancelParentSelfEnrollment(serviceClient, auth.user.id, eventId);

      return NextResponse.json(
        {
          data: {
            enrollmentId: checkout.enrollmentId,
            paymentId: checkout.paymentId,
            paymentPageUrl: checkout.paymentPageUrl,
            requiresPayment: true,
            alreadyEnrolled: false,
            eventTitle: checkout.eventTitle,
            amountTryCents: checkout.amountTryCents,
            originalAmountTryCents: checkout.originalAmountTryCents,
            discountTryCents: checkout.discountTryCents,
            couponCode: checkout.couponCode,
            studentName: child.full_name,
          },
        },
        { status: 201 },
      );
    } catch (checkoutError) {
      if (checkoutError instanceof CapacityFullError) {
        return NextResponse.json({ error: checkoutError.message }, { status: 409 });
      }
      const message =
        checkoutError instanceof Error ? checkoutError.message : "Ödeme başlatılamadı.";
      if (message === "ALREADY_ENROLLED") {
        const { data: existing } = await serviceClient
          .from("enrollments")
          .select("id")
          .eq("user_id", studentId)
          .eq("event_id", eventId)
          .maybeSingle();
        return NextResponse.json({
          data: {
            enrollmentId: existing?.id,
            alreadyEnrolled: true,
            eventTitle: event.title,
          },
        });
      }
      console.error("[parent enroll paid checkout]", message);
      return NextResponse.json({ error: message }, { status: 502 });
    }
  }

  try {
    const reserved = await tryReserveCapacityAndEnroll(serviceClient, {
      eventId,
      userId: studentId,
      targetStatus: "registered",
      enrollmentSource: "parent",
    });

    await cancelParentSelfEnrollment(serviceClient, auth.user.id, eventId);

    if (reserved.alreadyEnrolled) {
      return NextResponse.json({
        data: {
          enrollmentId: reserved.enrollmentId,
          alreadyEnrolled: true,
          eventTitle: event.title,
        },
      });
    }

    scheduleAdminParentEnrollmentNotify(serviceClient, {
      enrollmentId: reserved.enrollmentId,
      paymentLabel:
        paymentMode === "external" ? "Kurum/okul tahsilatı" : "Ücretsiz kayıt",
      alreadyEnrolled: false,
    });

    return NextResponse.json(
      {
        data: {
          enrollmentId: reserved.enrollmentId,
          alreadyEnrolled: false,
          eventTitle: event.title,
          studentName: child.full_name,
          revived: reserved.revived,
        },
      },
      { status: reserved.revived ? 200 : 201 },
    );
  } catch (reserveError) {
    if (reserveError instanceof CapacityFullError) {
      return NextResponse.json({ error: reserveError.message }, { status: 409 });
    }
    console.error("[parent enroll reserve]", reserveError);
    return NextResponse.json(
      {
        error:
          reserveError instanceof Error ? reserveError.message : "Kayıt oluşturulamadı.",
      },
      { status: 500 },
    );
  }
}
