import { NextResponse } from "next/server";
import { z } from "zod";

import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";

const schema = z.object({
  password: z.string().min(6).max(72),
});

export async function POST(request: Request) {
  const json = await request.json().catch(() => null);
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Yeni şifre en az 6 karakter olmalı." },
      { status: 400 },
    );
  }

  const client = await createSupabaseServerClient();
  if (!client) {
    return NextResponse.json({ error: "Sunucu yapılandırması eksik." }, { status: 500 });
  }

  const { data: auth } = await client.auth.getUser();
  if (!auth?.user) {
    return NextResponse.json(
      { error: "Oturum bulunamadı. E-postadaki bağlantıyı yeniden açın." },
      { status: 401 },
    );
  }

  const { error } = await client.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("[update-password]", error.message);
    return NextResponse.json(
      { error: "Şifre güncellenemedi. Bağlantının süresi dolmuş olabilir." },
      { status: 400 },
    );
  }

  return NextResponse.json({ data: { ok: true } });
}
