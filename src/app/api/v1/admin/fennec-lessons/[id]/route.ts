import { NextResponse } from "next/server";

import { requireAdminApiAccess } from "@/infrastructure/auth/require-admin-api-access";
import { apiCatchResponse } from "@/shared/utils/api-error";

interface PatchBody {
  title?: string;
  bookletPages?: string | null;
  description?: string | null;
  weekNumber?: number;
  sortOrder?: number;
  youtubeVideoId?: string | null;
  checklistLabels?: string[];
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requireAdminApiAccess();
    if (access.response) {
      return access.response;
    }

    const { id: lessonId } = await context.params;
    const body = (await request.json()) as PatchBody;

    const lessonUpdates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (body.title !== undefined) {
      lessonUpdates.title = body.title.trim();
    }
    if (body.bookletPages !== undefined) {
      lessonUpdates.booklet_pages = body.bookletPages?.trim() || null;
    }
    if (body.description !== undefined) {
      lessonUpdates.description = body.description?.trim() || null;
    }
    if (body.weekNumber !== undefined) {
      lessonUpdates.week_number = body.weekNumber;
    }
    if (body.sortOrder !== undefined) {
      lessonUpdates.sort_order = body.sortOrder;
    }

    const { error: lessonError } = await access.client
      .from("fennec_lessons")
      .update(lessonUpdates)
      .eq("id", lessonId);

    if (lessonError) {
      return NextResponse.json({ error: lessonError.message }, { status: 400 });
    }

    if (body.youtubeVideoId !== undefined) {
      const youtubeVideoId = body.youtubeVideoId?.trim() || null;
      if (!youtubeVideoId) {
        await access.client.from("lesson_videos").delete().eq("lesson_id", lessonId);
      } else {
        const { data: existing } = await access.client
          .from("lesson_videos")
          .select("id")
          .eq("lesson_id", lessonId)
          .maybeSingle();

        if (existing) {
          const { error } = await access.client
            .from("lesson_videos")
            .update({ youtube_video_id: youtubeVideoId, updated_at: new Date().toISOString() })
            .eq("lesson_id", lessonId);
          if (error) {
            return NextResponse.json({ error: error.message }, { status: 400 });
          }
        } else {
          const { error } = await access.client.from("lesson_videos").insert({
            lesson_id: lessonId,
            youtube_video_id: youtubeVideoId,
          });
          if (error) {
            return NextResponse.json({ error: error.message }, { status: 400 });
          }
        }
      }
    }

    if (body.checklistLabels !== undefined) {
      await access.client.from("lesson_checklist_items").delete().eq("lesson_id", lessonId);
      const labels = body.checklistLabels.map((label) => label.trim()).filter(Boolean);
      if (labels.length > 0) {
        const { error } = await access.client.from("lesson_checklist_items").insert(
          labels.map((label, index) => ({
            lesson_id: lessonId,
            sort_order: index + 1,
            label,
          })),
        );
        if (error) {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }
      }
    }

    return NextResponse.json({ data: { ok: true } });
  } catch (error) {
    return apiCatchResponse(error, "Ders güncellenemedi.", {
      logLabel: "[admin fennec-lessons PATCH]",
      status: 500,
    });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const access = await requireAdminApiAccess();
    if (access.response) {
      return access.response;
    }

    const { id: lessonId } = await context.params;
    const { error } = await access.client.from("fennec_lessons").delete().eq("id", lessonId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ data: { ok: true } });
  } catch (error) {
    return apiCatchResponse(error, "Ders silinemedi.", {
      logLabel: "[admin fennec-lessons DELETE]",
      status: 500,
    });
  }
}
