const DESKBOT_EVENT_PATTERN = /duko|desk\s*bot|deskbot/i;
const PRINTER_COURSE_PATTERN = /3\s*d.{0,40}yaz[iı]?c|3d-yaz|yaz[iı]c[iı].{0,24}teknoloji/i;

/** Completed 3D printer training, excluding DeskBot / Duko courses. */
export function isCompletedPrinterTraining(input: {
  status: string;
  title?: string | null;
  slug?: string | null;
  programCode?: string | null;
}): boolean {
  if (input.status !== "completed") {
    return false;
  }

  const haystack = `${input.title ?? ""} ${input.slug ?? ""} ${input.programCode ?? ""}`;
  if (DESKBOT_EVENT_PATTERN.test(haystack)) {
    return false;
  }

  if ((input.programCode ?? "").trim().toUpperCase() === "3DMO") {
    return true;
  }

  return PRINTER_COURSE_PATTERN.test(haystack);
}
