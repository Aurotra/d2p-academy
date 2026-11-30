import "server-only";

import { getStudentSession } from "@/infrastructure/auth/get-student-session";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";

export type KitActivationActor = {
  profileId: string;
  kind: "parent" | "student" | "instructor" | "admin";
};

/**
 * Parent/instructor/admin via Supabase cookie, or student via JWT cookie.
 */
export async function resolveKitActivationActor(): Promise<KitActivationActor | null> {
  const student = await getStudentSession();
  if (student?.sub) {
    return { profileId: student.sub, kind: "student" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.is_active === false) {
    return null;
  }

  const role = profile.role as KitActivationActor["kind"] | "parent";
  if (role === "student") {
    // Username students should use JWT path; email-student rare — still allow.
    return { profileId: profile.id, kind: "student" };
  }

  if (role === "admin" || role === "instructor" || role === "parent") {
    return { profileId: profile.id, kind: role };
  }

  return { profileId: profile.id, kind: "parent" };
}
