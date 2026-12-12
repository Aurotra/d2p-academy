import { normalizePersonName } from "@/infrastructure/invoices/normalize-person-name";

export interface InvoiceMatchCandidate {
  id: string;
  fullName: string;
  email: string | null;
  role: "parent" | "student";
  parentId: string | null;
}

export interface InvoiceMatchResult {
  status: "matched" | "unmatched" | "ambiguous";
  parentId: string | null;
  matchedProfileId: string | null;
  detectedName: string | null;
  recipientEmail: string | null;
  note: string | null;
}

function usableName(name: string): boolean {
  const tokens = name.split(" ").filter((token) => token.length >= 2);
  return tokens.length >= 2 && name.length >= 5;
}

export function matchInvoiceToProfile(input: {
  pdfText: string;
  fileName: string;
  candidates: InvoiceMatchCandidate[];
}): InvoiceMatchResult {
  const haystack = normalizePersonName(`${input.pdfText}\n${input.fileName}`);
  const hits = input.candidates
    .map((candidate) => {
      const normalized = normalizePersonName(candidate.fullName);
      if (!usableName(normalized) || !haystack.includes(normalized)) {
        return null;
      }
      return { candidate, normalized };
    })
    .filter((hit): hit is { candidate: InvoiceMatchCandidate; normalized: string } => hit !== null)
    .sort((a, b) => b.normalized.length - a.normalized.length);

  const uniqueHits = hits.filter(
    (hit, index) => !hits.slice(0, index).some((longer) => longer.normalized.includes(hit.normalized)),
  );

  if (uniqueHits.length === 0) {
    const emptyText = normalizePersonName(input.pdfText).length < 8;
    return {
      status: "unmatched",
      parentId: null,
      matchedProfileId: null,
      detectedName: null,
      recipientEmail: null,
      note: emptyText
        ? "PDF metni okunamadı ve dosya adından eşleşme bulunamadı."
        : "Faturadaki isim kayıtlı veli veya öğrenciyle eşleşmedi.",
    };
  }

  const households = new Map<string, { candidate: InvoiceMatchCandidate; normalized: string }>();
  for (const hit of uniqueHits) {
    const parentKey =
      hit.candidate.role === "parent" ? hit.candidate.id : hit.candidate.parentId ?? "";
    if (!parentKey) {
      continue;
    }
    const current = households.get(parentKey);
    if (!current || hit.normalized.length > current.normalized.length) {
      households.set(parentKey, hit);
    }
  }

  if (households.size === 0) {
    return {
      status: "unmatched",
      parentId: null,
      matchedProfileId: uniqueHits[0]?.candidate.id ?? null,
      detectedName: uniqueHits[0]?.candidate.fullName ?? null,
      recipientEmail: null,
      note: "İsim eşleşti ama bağlı veli hesabı yok.",
    };
  }

  if (households.size > 1) {
    const names = [...households.values()].map((hit) => hit.candidate.fullName).join(", ");
    return {
      status: "ambiguous",
      parentId: null,
      matchedProfileId: null,
      detectedName: names,
      recipientEmail: null,
      note: `Birden fazla kişiye uyuyor: ${names}`,
    };
  }

  const [parentId, hit] = [...households.entries()][0]!;
  const parent = input.candidates.find((candidate) => candidate.id === parentId && candidate.role === "parent");
  const email = parent?.email?.trim() || null;

  if (!email) {
    return {
      status: "unmatched",
      parentId,
      matchedProfileId: hit.candidate.id,
      detectedName: hit.candidate.fullName,
      recipientEmail: null,
      note: "Veli eşleşti ama kayıtlı e-posta yok.",
    };
  }

  return {
    status: "matched",
    parentId,
    matchedProfileId: hit.candidate.id,
    detectedName: hit.candidate.fullName,
    recipientEmail: email,
    note: null,
  };
}
