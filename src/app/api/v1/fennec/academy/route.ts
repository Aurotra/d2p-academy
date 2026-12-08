import { NextResponse } from "next/server";

import { fetchFennecAcademy } from "@/infrastructure/fennec/fetch-fennec-academy";
import { resolveFennecAcademyActor } from "@/infrastructure/fennec/resolve-fennec-academy-actor";
import { apiCatchResponse } from "@/shared/utils/api-error";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const studentId = url.searchParams.get("studentId");
    const actor = await resolveFennecAcademyActor(studentId);
    if (!actor.ok) {
      return actor.response;
    }

    const payload = await fetchFennecAcademy(actor.serviceClient, actor.studentId);
    if (!payload) {
      return NextResponse.json(
        {
          error: "Bu öğrenci için aktif Fennec Duko erişimi yok.",
          code: "NO_ACCESS",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({ data: payload });
  } catch (error) {
    return apiCatchResponse(error, "Akademi verisi alınamadı.", {
      logLabel: "[fennec academy]",
      status: 500,
    });
  }
}
