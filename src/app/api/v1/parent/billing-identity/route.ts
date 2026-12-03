import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";

/** Prefill for the parent checkout T.C. kimlik field. Only the signed-in parent. */
export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Sunucu yapılandırması eksik." }, { status: 500 });
  }

  const { data: auth } = await supabase.auth.getUser();
  if (!auth?.user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("billing_national_id")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ data: { nationalId: null } });
  }

  const nationalId =
    typeof data?.billing_national_id === "string" ? data.billing_national_id : null;

  return NextResponse.json({ data: { nationalId } });
}
