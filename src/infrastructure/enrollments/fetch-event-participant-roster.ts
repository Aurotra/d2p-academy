import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { ADMIN_ENROLLMENT_VISIBLE_EVENT_STATUSES } from "@/shared/constants/event-status";
import { GRADE_LEVEL_OPTIONS, PROFILE_GENDER_OPTIONS } from "@/shared/constants/profile-options";
import { isStudentParticipantProfile } from "@/shared/utils/student-participant-profile";

const ROSTER_STATUSES = ["registered", "attended", "completed"] as const;

export type EventParticipantRosterRow = {
  enrollmentId: string;
  status: string;
  childName: string;
  gender: string;
  genderLabel: string;
  gradeLevel: string;
  gradeLabel: string;
  schoolName: string;
  cityDistrict: string;
  username: string | null;
  parentName: string;
  parentPhone: string;
  parentEmail: string | null;
  healthNote: string | null;
};

export type EventParticipantRoster = {
  eventId: string;
  eventTitle: string;
  eventStartAt: string | null;
  eventLocation: string | null;
  rows: EventParticipantRosterRow[];
};

export type EventRosterOption = {
  id: string;
  title: string;
  startAt: string;
};

function unwrapOne<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function genderLabel(value: string | null | undefined): string {
  const match = PROFILE_GENDER_OPTIONS.find((option) => option.value === value);
  return match?.label ?? (value?.trim() || "—");
}

function gradeLabel(value: string | null | undefined): string {
  const match = GRADE_LEVEL_OPTIONS.find((option) => option.value === value);
  return match?.label ?? (value?.trim() || "—");
}

function pickPhone(...candidates: Array<string | null | undefined>): string {
  for (const candidate of candidates) {
    const trimmed = candidate?.trim() ?? "";
    if (trimmed) return trimmed;
  }
  return "";
}

export async function listRosterEventOptions(
  client: SupabaseClient,
): Promise<EventRosterOption[]> {
  const { data, error } = await client
    .from("events")
    .select("id, title, start_at")
    .in("status", [...ADMIN_ENROLLMENT_VISIBLE_EVENT_STATUSES])
    .eq("is_hybrid_kit_shadow", false)
    .order("start_at", { ascending: false })
    .limit(80);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((event) => ({
    id: event.id as string,
    title: (event.title as string) || "Etkinlik",
    startAt: event.start_at as string,
  }));
}

export async function fetchEventParticipantRoster(
  client: SupabaseClient,
  eventId: string,
): Promise<EventParticipantRoster | null> {
  const { data: event, error: eventError } = await client
    .from("events")
    .select("id, title, start_at, location_name, status")
    .eq("id", eventId)
    .maybeSingle();

  if (eventError) {
    throw new Error(eventError.message);
  }
  if (!event) {
    return null;
  }

  const { data: enrollmentRows, error: enrollmentError } = await client
    .from("enrollments")
    .select(
      `
      id,
      status,
      registered_at,
      profiles (
        id,
        full_name,
        email,
        username,
        role,
        gender,
        grade_level,
        school_name,
        city_district,
        parent_phone,
        parent_id
      )
    `,
    )
    .eq("event_id", eventId)
    .in("status", [...ROSTER_STATUSES])
    .order("registered_at", { ascending: true });

  if (enrollmentError) {
    throw new Error(enrollmentError.message);
  }

  const enrollments = enrollmentRows ?? [];
  const enrollmentIds = enrollments.map((row) => row.id as string);
  const parentIds = Array.from(
    new Set(
      enrollments
        .map((row) => unwrapOne(row.profiles as { parent_id?: string | null } | null)?.parent_id)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const parentsById = new Map<
    string,
    { full_name: string | null; email: string | null; parent_phone: string | null }
  >();
  if (parentIds.length > 0) {
    const { data: parents, error: parentError } = await client
      .from("profiles")
      .select("id, full_name, email, parent_phone")
      .in("id", parentIds);
    if (parentError) {
      throw new Error(parentError.message);
    }
    for (const parent of parents ?? []) {
      parentsById.set(parent.id as string, {
        full_name: (parent.full_name as string | null) ?? null,
        email: (parent.email as string | null) ?? null,
        parent_phone: (parent.parent_phone as string | null) ?? null,
      });
    }
  }

  const healthByEnrollment = new Map<string, string>();
  if (enrollmentIds.length > 0) {
    const { data: notes, error: healthError } = await client
      .from("health_notes")
      .select("enrollment_id, note")
      .in("enrollment_id", enrollmentIds);
    if (healthError) {
      throw new Error(healthError.message);
    }
    for (const note of notes ?? []) {
      const text = typeof note.note === "string" ? note.note.trim() : "";
      if (text && note.enrollment_id) {
        healthByEnrollment.set(note.enrollment_id as string, text);
      }
    }
  }

  const rows: EventParticipantRosterRow[] = [];

  for (const enrollment of enrollments) {
    const profile = unwrapOne(
      enrollment.profiles as
        | {
            id: string;
            full_name: string | null;
            email: string | null;
            username: string | null;
            role: string | null;
            gender: string | null;
            grade_level: string | null;
            school_name: string | null;
            city_district: string | null;
            parent_phone: string | null;
            parent_id: string | null;
          }
        | {
            id: string;
            full_name: string | null;
            email: string | null;
            username: string | null;
            role: string | null;
            gender: string | null;
            grade_level: string | null;
            school_name: string | null;
            city_district: string | null;
            parent_phone: string | null;
            parent_id: string | null;
          }[]
        | null,
    );

    if (!profile || !isStudentParticipantProfile(profile)) {
      continue;
    }

    const parent = profile.parent_id ? parentsById.get(profile.parent_id) : undefined;
    const parentPhone = pickPhone(profile.parent_phone, parent?.parent_phone);

    rows.push({
      enrollmentId: enrollment.id as string,
      status: enrollment.status as string,
      childName: profile.full_name?.trim() || "Öğrenci",
      gender: profile.gender?.trim() || "",
      genderLabel: genderLabel(profile.gender),
      gradeLevel: profile.grade_level?.trim() || "",
      gradeLabel: gradeLabel(profile.grade_level),
      schoolName: profile.school_name?.trim() || "—",
      cityDistrict: profile.city_district?.trim() || "—",
      username: profile.username?.trim() || null,
      parentName: parent?.full_name?.trim() || "—",
      parentPhone: parentPhone || "—",
      parentEmail: parent?.email?.trim() || null,
      healthNote: healthByEnrollment.get(enrollment.id as string) ?? null,
    });
  }

  rows.sort((left, right) =>
    left.childName.localeCompare(right.childName, "tr", { sensitivity: "base" }),
  );

  return {
    eventId: event.id as string,
    eventTitle: (event.title as string) || "Etkinlik",
    eventStartAt: (event.start_at as string | null) ?? null,
    eventLocation: (event.location_name as string | null) ?? null,
    rows,
  };
}
