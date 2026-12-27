import { createServerClient } from "@supabase/ssr";
import type { NextRequest } from "next/server";

import { studentHasPrinterWorkshopAccess } from "@/infrastructure/printer/student-has-printer-workshop-access";

async function requestParentUserId(request: NextRequest): Promise<string | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll() {
        /* read-only gate */
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  return profile?.role === "parent" ? user.id : null;
}

export async function requestHasParentSession(request: NextRequest): Promise<boolean> {
  return (await requestParentUserId(request)) !== null;
}

/** Parent can open the workshop when at least one child completed the printer course. */
export async function requestParentHasPrinterWorkshopAccess(
  request: NextRequest,
): Promise<boolean> {
  const parentId = await requestParentUserId(request);
  if (!parentId) {
    return false;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return false;
  }

  const childrenUrl = new URL(`${supabaseUrl}/rest/v1/profiles`);
  childrenUrl.searchParams.set("select", "id");
  childrenUrl.searchParams.set("parent_id", `eq.${parentId}`);
  childrenUrl.searchParams.set("role", "eq.student");

  const response = await fetch(childrenUrl, {
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });
  if (!response.ok) {
    return false;
  }

  const children = (await response.json()) as Array<{ id: string }>;
  for (const child of children) {
    if (await studentHasPrinterWorkshopAccess(child.id)) {
      return true;
    }
  }

  return false;
}
