const DUKO_EVENT_PATTERN = /duko|desk\s*bot|deskbot/i;

const DUKO_STUDIO_ENROLLMENT_STATUSES = new Set([
  "registered",
  "attended",
  "completed",
]);

export function isDukoStudioEnrollment(input: {
  status: string;
  title?: string | null;
  slug?: string | null;
}): boolean {
  if (!DUKO_STUDIO_ENROLLMENT_STATUSES.has(input.status)) {
    return false;
  }

  return DUKO_EVENT_PATTERN.test(`${input.title ?? ""} ${input.slug ?? ""}`);
}
