import { redirect } from "next/navigation";

import { getAdminAccess } from "@/infrastructure/auth/get-admin-access";
import type { AdminFennecOrderDto } from "@/infrastructure/fennec/admin-fennec-order";
import {
  mapFennecKitOrderRow,
  type FennecKitOrderRow,
} from "@/infrastructure/fennec/map-fennec-order";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { AdminAkademiManager } from "@/presentation/components/admin/admin-akademi-manager";
import { FENNEC_COURSE_ID, FENNEC_KIT_VARIANTS } from "@/shared/constants/fennec-academy";

export const dynamic = "force-dynamic";

export default async function AdminAkademiPage() {
  const client = await createSupabaseServerClient();
  if (!client) {
    redirect("/login");
  }

  const adminAccess = await getAdminAccess(client);
  if (!adminAccess.authorized) {
    redirect("/login");
  }

  const [{ data: orderRows }, { data: lessonRows }] = await Promise.all([
    client
      .from("fennec_kit_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100),
    client
      .from("fennec_lessons")
      .select(
        `
        id,
        week_number,
        sort_order,
        title,
        booklet_pages,
        description,
        lesson_videos ( id, youtube_video_id ),
        lesson_checklist_items ( id, sort_order, label )
      `,
      )
      .eq("course_id", FENNEC_COURSE_ID)
      .order("week_number", { ascending: true })
      .order("sort_order", { ascending: true }),
  ]);

  const ordersRaw = (orderRows ?? []) as FennecKitOrderRow[];
  const buyerIds = [...new Set(ordersRaw.map((row) => row.buyer_id))];
  const studentIds = [...new Set(ordersRaw.map((row) => row.student_id))];
  const profileIds = [...new Set([...buyerIds, ...studentIds])];

  const { data: profiles } = profileIds.length
    ? await client
        .from("profiles")
        .select("id, full_name, email, username")
        .in("id", profileIds)
    : { data: [] as Array<{ id: string; full_name: string | null; email: string | null; username: string | null }> };

  const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

  const initialOrders: AdminFennecOrderDto[] = ordersRaw.map((row) => {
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

  return (
    <AdminAkademiManager
      initialOrders={initialOrders}
      initialLessons={(lessonRows ?? []) as never}
    />
  );
}
