import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { FENNEC_COURSE_ID, FENNEC_COURSE_SLUG } from "@/shared/constants/fennec-academy";

export interface FennecAcademyChecklistItem {
  id: string;
  sortOrder: number;
  label: string;
  checked: boolean;
}

export interface FennecAcademyLesson {
  id: string;
  weekNumber: number;
  sortOrder: number;
  title: string;
  bookletPages: string | null;
  description: string | null;
  youtubeVideoId: string | null;
  isCompleted: boolean;
  checklistsComplete: boolean;
  checklistItems: FennecAcademyChecklistItem[];
}

export interface FennecAcademyWeek {
  weekNumber: number;
  unlocked: boolean;
  complete: boolean;
  lessons: FennecAcademyLesson[];
}

export interface FennecAcademyPayload {
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  studentId: string;
  studentName: string;
  enrollmentId: string | null;
  orderId: string | null;
  accessGranted: boolean;
  shippingStatus: "preparing" | "shipped" | "delivered" | null;
  cargoCompany: string | null;
  cargoTrackingCode: string | null;
  preTestCompletedAt: string | null;
  postTestCompletedAt: string | null;
  certificateIssuedAt: string | null;
  weeksComplete: boolean;
  postTestUnlocked: boolean;
  weeks: FennecAcademyWeek[];
}

export async function fetchFennecAcademy(
  serviceClient: SupabaseClient,
  studentId: string,
): Promise<FennecAcademyPayload | null> {
  const { data: access } = await serviceClient.rpc("fennec_student_has_active_access", {
    p_student_id: studentId,
  });

  if (!access) {
    return null;
  }

  const [{ data: course }, { data: student }, { data: order }, { data: progress }, { data: lessons }] =
    await Promise.all([
      serviceClient
        .from("fennec_courses")
        .select("id, slug, title")
        .eq("id", FENNEC_COURSE_ID)
        .maybeSingle(),
      serviceClient.from("profiles").select("id, full_name").eq("id", studentId).maybeSingle(),
      serviceClient
        .from("fennec_kit_orders")
        .select(
          "id, enrollment_id, shipping_status, cargo_company, cargo_tracking_code, access_granted",
        )
        .eq("student_id", studentId)
        .eq("course_id", FENNEC_COURSE_ID)
        .eq("payment_status", "paid")
        .eq("access_granted", true)
        .order("paid_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      serviceClient
        .from("fennec_course_progress")
        .select(
          "enrollment_id, pre_test_completed_at, post_test_completed_at, certificate_issued_at, order_id",
        )
        .eq("student_id", studentId)
        .eq("course_id", FENNEC_COURSE_ID)
        .maybeSingle(),
      serviceClient
        .from("fennec_lessons")
        .select(
          `
          id,
          week_number,
          sort_order,
          title,
          booklet_pages,
          description,
          lesson_videos ( youtube_video_id ),
          lesson_checklist_items ( id, sort_order, label )
        `,
        )
        .eq("course_id", FENNEC_COURSE_ID)
        .order("week_number", { ascending: true })
        .order("sort_order", { ascending: true }),
    ]);

  if (!course || !student) {
    return null;
  }

  const lessonIds = (lessons ?? []).map((lesson) => lesson.id);
  const checklistIds = (lessons ?? []).flatMap((lesson) => {
    const items = Array.isArray(lesson.lesson_checklist_items)
      ? lesson.lesson_checklist_items
      : [];
    return items.map((item: { id: string }) => item.id);
  });

  const [{ data: lessonProgress }, { data: checklistProgress }] = await Promise.all([
    lessonIds.length
      ? serviceClient
          .from("lesson_progress")
          .select("lesson_id, is_completed")
          .eq("student_id", studentId)
          .in("lesson_id", lessonIds)
      : Promise.resolve({ data: [] as Array<{ lesson_id: string; is_completed: boolean }> }),
    checklistIds.length
      ? serviceClient
          .from("lesson_checklist_progress")
          .select("checklist_item_id")
          .eq("student_id", studentId)
          .in("checklist_item_id", checklistIds)
      : Promise.resolve({ data: [] as Array<{ checklist_item_id: string }> }),
  ]);

  const completedLessonIds = new Set(
    (lessonProgress ?? [])
      .filter((row) => row.is_completed)
      .map((row) => row.lesson_id),
  );
  const checkedItemIds = new Set(
    (checklistProgress ?? []).map((row) => row.checklist_item_id),
  );

  const weekNumbers = [1, 2, 3, 4] as const;
  const unlockFlags = await Promise.all(
    weekNumbers.map(async (weekNumber) => {
      const { data } = await serviceClient.rpc("is_week_unlocked", {
        p_student_id: studentId,
        p_course_id: FENNEC_COURSE_ID,
        p_week_number: weekNumber,
      });
      return Boolean(data);
    }),
  );
  const completeFlags = await Promise.all(
    weekNumbers.map(async (weekNumber) => {
      const { data } = await serviceClient.rpc("is_fennec_week_complete", {
        p_student_id: studentId,
        p_course_id: FENNEC_COURSE_ID,
        p_week_number: weekNumber,
      });
      return Boolean(data);
    }),
  );

  const weeks: FennecAcademyWeek[] = weekNumbers.map((weekNumber, index) => {
    const weekLessons = (lessons ?? [])
      .filter((lesson) => lesson.week_number === weekNumber)
      .map((lesson) => {
        const videoRow = Array.isArray(lesson.lesson_videos)
          ? lesson.lesson_videos[0]
          : lesson.lesson_videos;
        const items = (
          Array.isArray(lesson.lesson_checklist_items) ? lesson.lesson_checklist_items : []
        )
          .slice()
          .sort(
            (a: { sort_order: number }, b: { sort_order: number }) =>
              a.sort_order - b.sort_order,
          )
          .map((item: { id: string; sort_order: number; label: string }) => ({
            id: item.id,
            sortOrder: item.sort_order,
            label: item.label,
            checked: checkedItemIds.has(item.id),
          }));

        const checklistsComplete =
          items.length > 0 && items.every((item) => item.checked);

        return {
          id: lesson.id,
          weekNumber: lesson.week_number,
          sortOrder: lesson.sort_order,
          title: lesson.title,
          bookletPages: lesson.booklet_pages,
          description: lesson.description,
          youtubeVideoId:
            unlockFlags[index] && videoRow && typeof videoRow.youtube_video_id === "string"
              ? videoRow.youtube_video_id
              : null,
          isCompleted: completedLessonIds.has(lesson.id),
          checklistsComplete,
          checklistItems: items,
        } satisfies FennecAcademyLesson;
      });

    return {
      weekNumber,
      unlocked: unlockFlags[index] ?? false,
      complete: completeFlags[index] ?? false,
      lessons: weekLessons,
    };
  });

  const weeksComplete = completeFlags.every(Boolean);
  const preTestCompletedAt = progress?.pre_test_completed_at ?? null;
  const postTestCompletedAt = progress?.post_test_completed_at ?? null;

  return {
    courseId: course.id,
    courseSlug: course.slug || FENNEC_COURSE_SLUG,
    courseTitle: course.title,
    studentId: student.id,
    studentName: student.full_name ?? "",
    enrollmentId: progress?.enrollment_id ?? order?.enrollment_id ?? null,
    orderId: progress?.order_id ?? order?.id ?? null,
    accessGranted: Boolean(order?.access_granted),
    shippingStatus: (order?.shipping_status as FennecAcademyPayload["shippingStatus"]) ?? null,
    cargoCompany: order?.cargo_company ?? null,
    cargoTrackingCode: order?.cargo_tracking_code ?? null,
    preTestCompletedAt,
    postTestCompletedAt,
    certificateIssuedAt: progress?.certificate_issued_at ?? null,
    weeksComplete,
    postTestUnlocked: weeksComplete && Boolean(preTestCompletedAt) && !postTestCompletedAt
      ? true
      : weeksComplete && Boolean(preTestCompletedAt),
    weeks,
  };
}
