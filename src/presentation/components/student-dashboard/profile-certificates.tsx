import type { CertificateSummary } from "@/core/domain/username-student-progress";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(date);
}

export function ProfileCertificates({
  certificates,
  emptyLabel,
}: {
  certificates: CertificateSummary[];
  emptyLabel: string;
}) {
  return (
    <section className="rounded-[2rem] border border-border-surface bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold text-navy-950">Sertifikalar</h2>
      {certificates.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{emptyLabel}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {certificates.map((certificate) => (
            <li
              key={certificate.certificateCode}
              className="flex flex-col gap-2 rounded-2xl border border-border-surface p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-semibold text-navy-950">{certificate.certificateCode}</p>
                <p className="text-sm text-muted">{formatDate(certificate.issuedAt)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={certificate.verifyUrl ?? `/dogrula/${certificate.certificateCode}`}
                  className="inline-flex rounded-xl border-2 border-document-primary bg-white px-4 py-2 text-sm font-semibold text-document-primary transition hover:bg-document-primary/5"
                >
                  Doğrula
                </a>
                {certificate.pdfUrl ? (
                  <a
                    href={certificate.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex rounded-xl bg-document-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-document-primary-hover"
                  >
                    PDF
                  </a>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
