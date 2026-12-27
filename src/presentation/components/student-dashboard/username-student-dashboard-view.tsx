import Link from "next/link";

import type {
  BadgeSummary,
  CertificateSummary,
  EnrollmentSummary,
  StudentProgress,
} from "@/core/domain/username-student-progress";
import { BRAND_SURFACE_GRADIENT } from "@/shared/constants/brand-surfaces";
import { Badge } from "@/presentation/components/ui/badge";
import { EnrollmentFormProgress } from "@/presentation/components/dashboard/enrollment-form-progress";
import { EnrollmentAttendanceProgress } from "@/presentation/components/dashboard/enrollment-attendance-progress";
import { StudentOnboardingGuide } from "@/presentation/components/student-dashboard/student-onboarding-guide";
import { formatPostTestDeadlineLabel } from "@/shared/utils/post-test-unlock";
interface UsernameStudentDashboardViewProps {
  username: string;
  fullName?: string | null;
  progress: StudentProgress;
  loadError?: string | null;
  showDukoStudio?: boolean;
  showPrinterWorkshop?: boolean;
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Istanbul",
  }).format(date);
}

const STATUS_LABELS: Record<string, string> = {
  pending_payment: "Ödeme bekleniyor",
  registered: "Kayıtlı",
  attended: "Katıldı",
  completed: "Tamamlandı",
  cancelled: "İptal",
  no_show: "Gelmedi",
};

function isRegistrationComplete(item: EnrollmentSummary): boolean {
  const requiresPreTest = item.requiresPreTest !== false;
  return (
    Boolean(item.intakeCompleted) &&
    Boolean(item.consentsCompleted) &&
    (!requiresPreTest || Boolean(item.preTestCompleted))
  );
}

function EnrollmentAction({ item }: { item: EnrollmentSummary }) {
  if (item.certificateCode) {
    return (
      <p className="mt-3 text-sm font-semibold text-amber-800">
        Sertifika bekleniyor
      </p>
    );
  }

  const requiresSurveys = item.requiresSurveys !== false;
  const registrationDone = isRegistrationComplete(item);
  const postTestPending =
    requiresSurveys && item.postTestUnlocked && !item.postTestCompleted;

  if (!registrationDone) {
    return (
      <Link
        href={`/student-dashboard/enrollments/${item.enrollmentId}/forms`}
        className="mt-3 inline-flex text-sm font-semibold text-document-primary hover:underline"
      >
        Formları doldur →
      </Link>
    );
  }

  if (postTestPending) {
    const deadlineLabel = formatPostTestDeadlineLabel(item.postTestDeadlineAt);
    return (
      <div className="mt-3 space-y-1">
        <Link
          href={`/student-dashboard/enrollments/${item.enrollmentId}/forms`}
          className="inline-flex text-sm font-semibold text-document-primary hover:underline"
        >
          Son testi doldur (F03) →
        </Link>
        {deadlineLabel ? (
          <p className="text-xs text-amber-800">Son tarih: {deadlineLabel}</p>
        ) : null}
      </div>
    );
  }

  if (requiresSurveys && !item.postTestCompleted && !item.postTestUnlocked) {
    return (
      <p className="mt-3 text-sm font-semibold text-emerald-800">
        Etkinliğe kayıt tamamlandı. Son test (F03) etkinlik sonrası açılacak.
      </p>
    );
  }

  return null;
}

function EnrollmentsSection({ enrollments }: { enrollments: EnrollmentSummary[] }) {
  if (enrollments.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border-surface bg-surface-section px-4 py-8 text-center text-sm text-muted">
        Henüz etkinlik kaydın yok. Velin, öğretmenin veya admin seni bir etkinliğe kaydedebilir.
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {enrollments.map((item) => (
        <li
          key={item.enrollmentId}
          className="rounded-2xl border border-border-surface p-4 transition hover:border-cyan-200 hover:bg-cyan-50/40"
        >
          <div className="flex flex-wrap gap-2">
            <Badge tone="neutral">{STATUS_LABELS[item.status] ?? item.status}</Badge>
            {item.certificateCode ? <Badge tone="cyan">{item.certificateCode}</Badge> : null}
          </div>
          <h3 className="mt-2 font-semibold text-navy-950">{item.eventTitle}</h3>
          <p className="mt-1 text-sm text-muted">{formatDate(item.eventDate)}</p>
          {item.status !== "cancelled" ? (
            <>
              <EnrollmentFormProgress
                intakeCompleted={item.intakeCompleted}
                consentsCompleted={item.consentsCompleted}
                preTestCompleted={item.preTestCompleted}
                postTestCompleted={item.postTestCompleted}
                postTestUnlocked={item.postTestUnlocked}
                requiresPreTest={item.requiresPreTest}
                requiresSurveys={item.requiresSurveys}
              />
              <EnrollmentAttendanceProgress
                presentCount={item.presentCount}
                requiredLessonCount={item.requiredLessonCount}
                totalLessonCount={item.totalLessonCount}
                attendanceComplete={item.attendanceComplete}
              />
            </>
          ) : null}
          <EnrollmentAction item={item} />
        </li>
      ))}
    </ul>
  );
}

function CertificatesSection({ certificates }: { certificates: CertificateSummary[] }) {
  if (certificates.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border-surface bg-surface-section px-4 py-8 text-center text-sm text-muted">
        Henüz sertifikan yok. Etkinliklerini tamamladıkça burada görünecek.
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {certificates.map((cert) => (
        <li
          key={cert.certificateCode}
          className="flex flex-col gap-2 rounded-2xl border border-border-surface p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="font-semibold text-navy-950">{cert.certificateCode}</p>
            <p className="text-sm text-muted">{formatDate(cert.issuedAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={cert.verifyUrl ?? `/dogrula/${cert.certificateCode}`}
              className="inline-flex rounded-xl border-2 border-document-primary bg-white px-4 py-2 text-sm font-semibold text-document-primary transition hover:bg-document-primary/5"
            >
              Doğrula
            </Link>
            {cert.pdfUrl ? (
              <a
                href={cert.pdfUrl}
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
  );
}

function BadgesSection({ badges }: { badges: BadgeSummary[] }) {
  if (badges.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border-surface bg-surface-section px-4 py-8 text-center text-sm text-muted">
        Rozetler yakında burada. Şimdilik etkinlik ve sertifikalarını takip edebilirsin.
      </div>
    );
  }

  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {badges.map((badge) => (
        <li
          key={`${badge.code ?? badge.name}-${badge.awardedAt}`}
          className="rounded-2xl border border-border-surface p-4"
        >
          <p className="font-semibold text-navy-950">{badge.name}</p>
          {badge.description ? (
            <p className="mt-1 text-sm text-muted">{badge.description}</p>
          ) : null}
          <p className="mt-2 text-xs text-subtle">{formatDate(badge.awardedAt)}</p>
        </li>
      ))}
    </ul>
  );
}

export function UsernameStudentDashboardView({
  username,
  fullName,
  progress,
  loadError = null,
  showDukoStudio = false,
  showPrinterWorkshop = false,
}: UsernameStudentDashboardViewProps) {
  const greeting = fullName?.trim().split(/\s+/)[0] || username;

  return (
    <section className="bg-surface-section px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div
          className={`flex flex-col gap-4 rounded-[2rem] border border-border-surface ${BRAND_SURFACE_GRADIENT} p-8 text-navy-950 shadow-xl sm:flex-row sm:items-center sm:justify-between`}
        >
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-secondary">
              Öğrenci Paneli
            </p>
            <h1 className="mt-2 text-3xl font-black">Merhaba, {greeting}!</h1>
            <p className="mt-2 text-sm text-[var(--text-on-surface-soft)]">
              Etkinliklerini, sertifikalarını ve rozetlerini buradan takip edebilirsin.
            </p>
            <p className="mt-1 text-xs text-navy-900/70">@{username}</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end">
            <Link
              href="/student-dashboard/documents"
              className="inline-flex items-center justify-center rounded-xl border-2 border-document-primary bg-white px-5 py-3 text-sm font-semibold text-document-primary transition hover:bg-document-primary/5"
            >
              Dökümanlar
            </Link>
            <Link
              href="/student-dashboard/report"
              className="inline-flex items-center justify-center rounded-xl border-2 border-document-primary bg-white px-5 py-3 text-sm font-semibold text-document-primary transition hover:bg-document-primary/5"
            >
              Not Raporum
            </Link>
            <Link
              href="/student-dashboard/profile"
              className="inline-flex items-center justify-center rounded-xl border-2 border-document-primary bg-white px-5 py-3 text-sm font-semibold text-document-primary transition hover:bg-document-primary/5"
            >
              Profilim
            </Link>
            {showDukoStudio ? (
              <a
                href="/duko-studyo/index.html?from=student"
                className="inline-flex items-center justify-center rounded-xl bg-[#E8731A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#d46612]"
              >
                Duko Stüdyo
              </a>
            ) : null}
            {showPrinterWorkshop ? (
              <a
                href="/3d-yazici-atolyesi/index.html?from=student"
                className="inline-flex items-center justify-center rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-navy-900/90"
              >
                3D Yazıcı Atölyesi
              </a>
            ) : null}
            <Link
              href="/tasarim?from=student"
              className="inline-flex items-center justify-center rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-navy-900/90"
            >
              D2P Tasarım
            </Link>
          </div>
        </div>

        {loadError ? (
          <div
            className="mt-6 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-950"
            role="alert"
          >
            <p className="font-bold">Panel verileri yüklenemedi</p>
            <p className="mt-1">{loadError}</p>
          </div>
        ) : null}

        {!loadError && progress.enrollments.length === 0 ? (
          <div className="mt-8">
            <StudentOnboardingGuide />
          </div>
        ) : null}

        <div className="mt-8 space-y-8">
          <div className="rounded-[2rem] border border-border-surface bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-bold text-navy-950">Etkinliklerim</h2>
            <EnrollmentsSection enrollments={progress.enrollments} />
          </div>

          <div className="rounded-[2rem] border border-border-surface bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-bold text-navy-950">Sertifikalarım</h2>
            <CertificatesSection certificates={progress.certificates} />
          </div>

          <div className="rounded-[2rem] border border-border-surface bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-bold text-navy-950">Rozetlerim</h2>
            <BadgesSection badges={progress.badges} />
          </div>
        </div>
      </div>
    </section>
  );
}
