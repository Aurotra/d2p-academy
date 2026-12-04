import { NextResponse } from "next/server";
import { z } from "zod";

import { enforcePublicPostRateLimit } from "@/infrastructure/auth/public-post-rate-limit";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { SITE_URL } from "@/shared/constants/site";

const schema = z.object({
  email: z.string().email(),
});

const SUCCESS_MESSAGE =
  "E-posta kayıtlıysa şifre sıfırlama bağlantısı gönderildi. Gelen kutusu ve spam klasörünü kontrol edin.";

export async function POST(request: Request) {
  const rateLimited = await enforcePublicPostRateLimit(request, "forgot-password", {
    maxAttempts: 8,
    windowMs: 15 * 60 * 1000,
  });
  if (rateLimited) {
    return rateLimited;
  }

  const json = await request.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçerli bir e-posta girin." }, { status: 400 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const client = await createSupabaseServerClient();
  if (!client) {
    return NextResponse.json({ error: "Sunucu yapılandırması eksik." }, { status: 500 });
  }

  const redirectTo = `${SITE_URL}/auth/callback?next=${encodeURIComponent("/sifre-yenile")}`;
  const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });

  if (error) {
    console.error("[forgot-password]", error.message);
    // Do not reveal whether the address exists.
    return NextResponse.json({ data: { message: SUCCESS_MESSAGE } });
  }

  return NextResponse.json({ data: { message: SUCCESS_MESSAGE } });
}
