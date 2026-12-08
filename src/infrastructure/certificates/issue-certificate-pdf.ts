import type { SupabaseClient } from "@supabase/supabase-js";

import {
  generateCertificatePdfBuffer,
  type CertificateTemplateData,
} from "@/lib/certificates/generate-pdf";
import { SITE_URL } from "@/shared/constants/site";

interface InstructorAssignmentRow {
  sort_order: number;
  instructor: { full_name: string } | { full_name: string }[] | null;
}

interface CertificatePdfSourceRow {
  id: string;
  certificate_code: string;
  issued_at: string;
  profiles: { full_name: string } | { full_name: string }[] | null;
  events:
    | {
        title: string;
        program_code: string | null;
        location_name: string | null;
        is_online: boolean;
        event_instructors: InstructorAssignmentRow[] | null;
      }
    | {
        title: string;
        program_code: string | null;
        location_name: string | null;
        is_online: boolean;
        event_instructors: InstructorAssignmentRow[] | null;
      }[]
    | null;
}

function pickOne<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value ?? null;
}

function formatIssueDate(value: string): string {
  return new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(new Date(value));
}

function resolveLocationLabel(event: {
  location_name: string | null;
  is_online: boolean;
} | null): string {
  if (!event) {
    return "D2P Academy";
  }
  if (event.is_online) {
    return "Çevrimiçi";
  }
  const name = event.location_name?.trim();
  return name && name.length > 0 ? name : "D2P Academy";
}

function resolveInstructorNames(
  assignments: InstructorAssignmentRow[] | null | undefined,
): string {
  const names = [...(assignments ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((row) => pickOne(row.instructor)?.full_name)
    .filter((name): name is string => Boolean(name));

  return names.length > 0 ? names.join(" & ") : "D2P Academy";
}

function buildTemplateData(row: CertificatePdfSourceRow): CertificateTemplateData {
  const profile = pickOne(row.profiles);
  const event = pickOne(row.events);
  const eventTitle = event?.title ?? "Eğitim Programı";
  const programCode = (event?.program_code ?? "").trim().toUpperCase();
  const isFnk = programCode === "FNK";
  const isDiscovery = !isFnk && eventTitle.toLowerCase().includes("discovery");

  return {
    certificateCode: row.certificate_code,
    studentName: profile?.full_name ?? "Öğrenci",
    programName: isFnk
      ? "Fennec Duko Hibrit Atölye"
      : isDiscovery
        ? "Discovery Camp"
        : eventTitle,
    workshopName: isFnk
      ? "Fennec Duko Workshop"
      : isDiscovery
        ? "Discovery Camp Workshop"
        : eventTitle,
    durationHours: isFnk ? "8" : "6",
    programSubtitle: isFnk ? "Maker" : isDiscovery ? "Explorer" : "Program",
    badgeName: isFnk
      ? "Fennec Maker"
      : isDiscovery
        ? "Discovery Explorer"
        : "Katılım Rozeti",
    issueDate: formatIssueDate(row.issued_at),
    locationName: resolveLocationLabel(event),
    instructorName: resolveInstructorNames(event?.event_instructors),
    instructorTitle: "ATH Mühendislik - D2P Academy",
    badgeImageUrl: isFnk
      ? `${SITE_URL}/badges/fennec-maker.png`
      : `${SITE_URL}/badges/discovery-explorer.png`,
    verificationUrl: `${SITE_URL}/dogrula/${encodeURIComponent(row.certificate_code)}`,
  };
}

export async function issueCertificatePdf(
  client: SupabaseClient,
  certificateId: string,
): Promise<string> {
  const { data, error } = await client
    .from("certificates")
    .select(
      `
      id,
      certificate_code,
      issued_at,
      profiles ( full_name ),
      events (
        title,
        program_code,
        location_name,
        is_online,
        event_instructors (
          sort_order,
          instructor:profiles ( full_name )
        )
      )
    `,
    )
    .eq("id", certificateId)
    .single();

  if (error || !data) {
    throw new Error(`Sertifika verisi alınamadı: ${error?.message ?? "Kayıt bulunamadı"}`);
  }

  const templateData = buildTemplateData(data as CertificatePdfSourceRow);
  const pdfBuffer = await generateCertificatePdfBuffer(templateData);
  const storagePath = `${certificateId}.pdf`;

  const { error: uploadError } = await client.storage
    .from("certificates")
    .upload(storagePath, pdfBuffer, {
      contentType: "application/pdf",
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`PDF yüklenemedi: ${uploadError.message}`);
  }

  const { data: publicUrlData } = client.storage.from("certificates").getPublicUrl(storagePath);
  const pdfUrl = publicUrlData.publicUrl;

  const { error: updateError } = await client
    .from("certificates")
    .update({ pdf_url: pdfUrl })
    .eq("id", certificateId);

  if (updateError) {
    throw new Error(`PDF bağlantısı kaydedilemedi: ${updateError.message}`);
  }

  return pdfUrl;
}
