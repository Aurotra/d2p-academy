import { NextResponse } from "next/server";

import type { SurveyDimensionsInput } from "@/core/domain/participant-forms";
import { resolveEnrollmentActorForEnrollment } from "@/infrastructure/auth/resolve-enrollment-actor";
import { stampFennecPreTestIfNeeded } from "@/infrastructure/fennec/stamp-fennec-tests";
import { SupabaseParticipantFormsRepository } from "@/infrastructure/repositories/supabase-participant-forms-repository";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import { apiCatchResponse } from "@/shared/utils/api-error";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id: enrollmentId } = await context.params;
    const actor = await resolveEnrollmentActorForEnrollment(enrollmentId);
    if (!actor.ok) {
      return actor.response;
    }

    const body = (await request.json()) as {
      skip?: boolean;
      survey?: SurveyDimensionsInput | null;
    };

    const repository = new SupabaseParticipantFormsRepository(actor.client);
    const data = await repository.submitPreTest(
      enrollmentId,
      actor.actorId,
      body.skip ? null : (body.survey ?? null),
    );

    try {
      await stampFennecPreTestIfNeeded({
        serviceClient: createServiceRoleClient(),
        enrollmentId,
        studentId: actor.actorId,
      });
    } catch (stampError) {
      console.error("[enrollments/pre-test] fennec stamp", stampError);
    }

    return NextResponse.json({ data });
  } catch (error) {
    return apiCatchResponse(error, "Ön test kaydedilemedi.", {
      logLabel: "[enrollments/pre-test]",
      status: 400,
    });
  }
}
