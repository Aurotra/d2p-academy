import { NextResponse } from "next/server";

import { resolveFennecAcademyActor } from "@/infrastructure/fennec/resolve-fennec-academy-actor";
import { maybeUnlockFnkPostTest } from "@/infrastructure/fennec/stamp-fennec-tests";
import { apiCatchResponse } from "@/shared/utils/api-error";

interface Body {
  studentId?: string;
  lessonId?: string;
  completed?: boolean;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const lessonId = body.lessonId?.trim() ?? "";
    if (!lessonId) {
      return NextResponse.json({ error: "Ders seçilmedi." }, { status: 400 });
    }
    if (!body.completed) {
      return NextResponse.json(
        { error: "Ders tamamlanma yalnızca true olarak işaretlenebilir." },
        { status: 400 },
      );
    }

    const actor = await resolveFennecAcademyActor(body.studentId);
    if (!actor.ok) {
      return actor.response;
    }

    const now = new Date().toISOString();
    const { error } = await actor.serviceClient.from("lesson_progress").upsert(
      {
        student_id: actor.studentId,
        lesson_id: lessonId,
        is_completed: true,
        completed_at: now,
        updated_at: now,
      },
      { onConflict: "student_id,lesson_id" },
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    await maybeUnlockFnkPostTest({
      serviceClient: actor.serviceClient,
      studentId: actor.studentId,
    });

    return NextResponse.json({ data: { ok: true } });
  } catch (error) {
    return apiCatchResponse(error, "Ders tamamlanamadı.", {
      logLabel: "[fennec lesson complete]",
      status: 400,
    });
  }
}
