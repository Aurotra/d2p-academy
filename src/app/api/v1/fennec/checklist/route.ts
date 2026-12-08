import { NextResponse } from "next/server";

import { resolveFennecAcademyActor } from "@/infrastructure/fennec/resolve-fennec-academy-actor";
import { apiCatchResponse } from "@/shared/utils/api-error";

interface Body {
  studentId?: string;
  checklistItemId?: string;
  checked?: boolean;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Body;
    const checklistItemId = body.checklistItemId?.trim() ?? "";
    if (!checklistItemId) {
      return NextResponse.json({ error: "Kontrol maddesi seçilmedi." }, { status: 400 });
    }

    const actor = await resolveFennecAcademyActor(body.studentId);
    if (!actor.ok) {
      return actor.response;
    }

    if (body.checked) {
      const { error } = await actor.serviceClient.from("lesson_checklist_progress").upsert(
        {
          student_id: actor.studentId,
          checklist_item_id: checklistItemId,
          checked_at: new Date().toISOString(),
        },
        { onConflict: "student_id,checklist_item_id" },
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    } else {
      const { error } = await actor.serviceClient
        .from("lesson_checklist_progress")
        .delete()
        .eq("student_id", actor.studentId)
        .eq("checklist_item_id", checklistItemId);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    }

    return NextResponse.json({ data: { ok: true } });
  } catch (error) {
    return apiCatchResponse(error, "Kontrol listesi güncellenemedi.", {
      logLabel: "[fennec checklist]",
      status: 400,
    });
  }
}
