import { NextResponse } from "next/server";

import { requireAdminApiAccess } from "@/infrastructure/auth/require-admin-api-access";
import { FENNEC_COURSE_ID } from "@/shared/constants/fennec-academy";
import { apiCatchResponse } from "@/shared/utils/api-error";

export async function GET() {
  try {
    const access = await requireAdminApiAccess();
    if (access.response) {
      return access.response;
    }

    const { data, error } = await access.client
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
      .order("sort_order", { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: data ?? [] });
  } catch (error) {
    return apiCatchResponse(error, "Dersler yüklenemedi.", {
      logLabel: "[admin fennec-lessons GET]",
      status: 500,
    });
  }
}

interface CreateBody {
  weekNumber?: number;
  sortOrder?: number;
  title?: string;
  bookletPages?: string | null;
  description?: string | null;
  youtubeVideoId?: string | null;
  checklistLabels?: string[];
}

export async function POST(request: Request) {
  try {
    const access = await requireAdminApiAccess();
    if (access.response) {
      return access.response;
    }

    const body = (await request.json()) as CreateBody;
    const title = body.title?.trim() ?? "";
    const weekNumber = Number(body.weekNumber);
    const sortOrder = Number(body.sortOrder ?? 1);

    if (!title || !Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 4) {
      return NextResponse.json({ error: "Hafta (1-4) ve başlık zorunludur." }, { status: 400 });
    }

    const { data: lesson, error: lessonError } = await access.client
      .from("fennec_lessons")
      .insert({
        course_id: FENNEC_COURSE_ID,
        week_number: weekNumber,
        sort_order: sortOrder,
        title,
        booklet_pages: body.bookletPages?.trim() || null,
        description: body.description?.trim() || null,
      })
      .select("id")
      .single();

    if (lessonError || !lesson) {
      return NextResponse.json(
        { error: lessonError?.message || "Ders oluşturulamadı." },
        { status: 400 },
      );
    }

    const youtubeVideoId = body.youtubeVideoId?.trim();
    if (youtubeVideoId) {
      const { error: videoError } = await access.client.from("lesson_videos").insert({
        lesson_id: lesson.id,
        youtube_video_id: youtubeVideoId,
      });
      if (videoError) {
        return NextResponse.json({ error: videoError.message }, { status: 400 });
      }
    }

    const labels = (body.checklistLabels ?? [])
      .map((label) => label.trim())
      .filter(Boolean);
    if (labels.length > 0) {
      const { error: checklistError } = await access.client
        .from("lesson_checklist_items")
        .insert(
          labels.map((label, index) => ({
            lesson_id: lesson.id,
            sort_order: index + 1,
            label,
          })),
        );
      if (checklistError) {
        return NextResponse.json({ error: checklistError.message }, { status: 400 });
      }
    }

    return NextResponse.json({ data: { id: lesson.id } }, { status: 201 });
  } catch (error) {
    return apiCatchResponse(error, "Ders oluşturulamadı.", {
      logLabel: "[admin fennec-lessons POST]",
      status: 500,
    });
  }
}
