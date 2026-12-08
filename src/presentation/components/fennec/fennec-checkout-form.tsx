"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import {
  FENNEC_KIT_VARIANTS,
  FENNEC_PRODUCT_PATH,
  type FennecKitVariantId,
  fennecKitAmountTryCents,
} from "@/shared/constants/fennec-academy";
import { GRADE_LEVEL_OPTIONS } from "@/shared/constants/profile-options";
import { formatTryCentsDisplay } from "@/core/domain/payment";
import { isValidTurkishNationalId } from "@/shared/utils/turkish-national-id";

interface StudentOption {
  id: string;
  full_name: string;
  username: string | null;
  grade_level: string | null;
  birth_date: string | null;
}

interface FennecCheckoutFormProps {
  buyerName: string;
  loginHref: string;
}

const currentYear = new Date().getFullYear();
const birthYears = Array.from({ length: 25 }, (_, index) => currentYear - 5 - index);

export function FennecCheckoutForm({ buyerName, loginHref }: FennecCheckoutFormProps) {
  const router = useRouter();
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [studentsError, setStudentsError] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [showNewChild, setShowNewChild] = useState(false);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birthYear, setBirthYear] = useState(String(currentYear - 10));
  const [gradeLevel, setGradeLevel] = useState("5");
  const [password, setPassword] = useState("");
  const [creatingChild, setCreatingChild] = useState(false);

  const [kitVariant, setKitVariant] = useState<FennecKitVariantId>("standard");
  const [shippingRecipientName, setShippingRecipientName] = useState(buyerName);
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingDistrict, setShippingDistrict] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [billingFullName, setBillingFullName] = useState(buyerName);
  const [billingAddress, setBillingAddress] = useState("");
  const [billingTcNo, setBillingTcNo] = useState("");
  const [distanceSalesAccepted, setDistanceSalesAccepted] = useState(false);
  const [preInformationAccepted, setPreInformationAccepted] = useState(false);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const amountTryCents = useMemo(() => fennecKitAmountTryCents(kitVariant), [kitVariant]);

  useEffect(() => {
    let cancelled = false;

    async function loadStudents() {
      setStudentsLoading(true);
      setStudentsError(null);
      try {
        const response = await fetch("/api/v1/parent/students");
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
          data?: { students?: StudentOption[] };
        } | null;

        if (!response.ok) {
          throw new Error(payload?.error || "Çocuk listesi alınamadı.");
        }

        const list = payload?.data?.students ?? [];
        if (!cancelled) {
          setStudents(list);
          if (list[0]?.id) {
            setSelectedStudentId(list[0].id);
          } else {
            setShowNewChild(true);
          }
        }
      } catch (loadError) {
        if (!cancelled) {
          setStudentsError(
            loadError instanceof Error ? loadError.message : "Çocuk listesi alınamadı.",
          );
        }
      } finally {
        if (!cancelled) {
          setStudentsLoading(false);
        }
      }
    }

    void loadStudents();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleCreateChild() {
    if (creatingChild) {
      return;
    }
    setCreatingChild(true);
    setError(null);
    try {
      const response = await fetch("/api/v1/parent/students", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          birthYear: Number(birthYear),
          gradeLevel,
          password,
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        data?: { student?: StudentOption };
      } | null;

      if (!response.ok || !payload?.data?.student) {
        throw new Error(payload?.error || "Çocuk hesabı oluşturulamadı.");
      }

      const created = payload.data.student;
      setStudents((prev) => [created, ...prev]);
      setSelectedStudentId(created.id);
      setShowNewChild(false);
      setPassword("");
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Çocuk hesabı oluşturulamadı.");
    } finally {
      setCreatingChild(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) {
      return;
    }
    if (!selectedStudentId) {
      setError("Öğrenci seçin veya yeni çocuk hesabı oluşturun.");
      return;
    }
    if (!isValidTurkishNationalId(billingTcNo)) {
      setError("Fatura için geçerli bir T.C. kimlik numarası girin.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/v1/fennec/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          studentId: selectedStudentId,
          kitVariant,
          shippingRecipientName,
          shippingPhone,
          shippingCity,
          shippingDistrict,
          shippingAddress,
          shippingPostalCode,
          billingFullName,
          billingAddress,
          billingTcNo,
          distanceSalesAccepted,
          preInformationAccepted,
          kvkkAccepted,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        code?: string;
        data?: { paymentPageUrl?: string };
      } | null;

      if (response.status === 401 || payload?.code === "AUTH_REQUIRED") {
        router.push(loginHref);
        return;
      }

      if (!response.ok || !payload?.data?.paymentPageUrl) {
        throw new Error(payload?.error || "Ödeme başlatılamadı.");
      }

      router.push(payload.data.paymentPageUrl);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Ödeme başlatılamadı.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-6">
        <section className="space-y-4 rounded-[1.5rem] border border-border-surface bg-white p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-xl font-black text-navy-950">Öğrenci hesabı</h2>
            <p className="mt-1 text-sm text-muted">
              Kit ve akademi erişimi seçilen çocuğa bağlanır. Telefon veya okul bilgisi gerekmez.
            </p>
          </div>

          {studentsLoading ? (
            <p className="text-sm text-muted">Çocuklar yükleniyor…</p>
          ) : studentsError ? (
            <p role="alert" className="rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">
              {studentsError}
            </p>
          ) : (
            <>
              {students.length > 0 ? (
                <label className="block text-sm font-semibold text-navy-950">
                  Kayıtlı çocuk
                  <select
                    value={selectedStudentId}
                    onChange={(event) => {
                      setSelectedStudentId(event.target.value);
                      setShowNewChild(false);
                    }}
                    className="mt-1.5 w-full rounded-xl border border-border-surface bg-surface-base px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
                  >
                    {students.map((student) => (
                      <option key={student.id} value={student.id}>
                        {student.full_name}
                        {student.username ? ` (@${student.username})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              <button
                type="button"
                onClick={() => setShowNewChild((prev) => !prev)}
                className="text-sm font-semibold text-document-primary hover:underline"
              >
                {showNewChild ? "Yeni çocuk formunu gizle" : "Yeni çocuk hesabı oluştur"}
              </button>

              {showNewChild ? (
                <div className="grid gap-3 rounded-2xl border border-border-surface bg-surface-section p-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold text-navy-950">
                    Ad
                    <input
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-border-surface bg-white px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
                    />
                  </label>
                  <label className="block text-sm font-semibold text-navy-950">
                    Soyad
                    <input
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-border-surface bg-white px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
                    />
                  </label>
                  <label className="block text-sm font-semibold text-navy-950">
                    Doğum yılı
                    <select
                      value={birthYear}
                      onChange={(event) => setBirthYear(event.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-border-surface bg-white px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
                    >
                      {birthYears.map((year) => (
                        <option key={year} value={year}>
                          {year}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-semibold text-navy-950">
                    Sınıf seviyesi
                    <select
                      value={gradeLevel}
                      onChange={(event) => setGradeLevel(event.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-border-surface bg-white px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
                    >
                      {GRADE_LEVEL_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-semibold text-navy-950 sm:col-span-2">
                    Giriş şifresi
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      minLength={6}
                      className="mt-1.5 w-full rounded-xl border border-border-surface bg-white px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
                    />
                    <span className="mt-1 block text-xs font-normal text-muted">
                      Kullanıcı adı ad + soyad + doğum yılından otomatik üretilir.
                    </span>
                  </label>
                  <button
                    type="button"
                    disabled={creatingChild}
                    onClick={() => void handleCreateChild()}
                    className="inline-flex items-center justify-center rounded-full bg-document-primary px-5 py-3 text-sm font-bold text-white disabled:opacity-60 sm:col-span-2"
                  >
                    {creatingChild ? "Oluşturuluyor…" : "Çocuk hesabını kaydet"}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </section>

        <section className="space-y-4 rounded-[1.5rem] border border-border-surface bg-white p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-xl font-black text-navy-950">Teslimat</h2>
            <p className="mt-1 text-sm text-muted">Kit kargo bilgileri. Telefon veliden alınır.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-navy-950 sm:col-span-2">
              Alıcı ad soyad
              <input
                required
                value={shippingRecipientName}
                onChange={(event) => setShippingRecipientName(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-surface bg-surface-base px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
              />
            </label>
            <label className="block text-sm font-semibold text-navy-950">
              Telefon
              <input
                required
                value={shippingPhone}
                onChange={(event) => setShippingPhone(event.target.value)}
                placeholder="05xx xxx xx xx"
                className="mt-1.5 w-full rounded-xl border border-border-surface bg-surface-base px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
              />
            </label>
            <label className="block text-sm font-semibold text-navy-950">
              Posta kodu
              <input
                value={shippingPostalCode}
                onChange={(event) => setShippingPostalCode(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-surface bg-surface-base px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
              />
            </label>
            <label className="block text-sm font-semibold text-navy-950">
              İl
              <input
                required
                value={shippingCity}
                onChange={(event) => setShippingCity(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-surface bg-surface-base px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
              />
            </label>
            <label className="block text-sm font-semibold text-navy-950">
              İlçe
              <input
                value={shippingDistrict}
                onChange={(event) => setShippingDistrict(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-surface bg-surface-base px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
              />
            </label>
            <label className="block text-sm font-semibold text-navy-950 sm:col-span-2">
              Açık adres
              <textarea
                required
                rows={3}
                value={shippingAddress}
                onChange={(event) => setShippingAddress(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-surface bg-surface-base px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
              />
            </label>
          </div>
        </section>

        <section className="space-y-4 rounded-[1.5rem] border border-border-surface bg-white p-5 shadow-sm sm:p-6">
          <div>
            <h2 className="text-xl font-black text-navy-950">Fatura</h2>
            <p className="mt-1 text-sm text-muted">
              Fatura kesimi için geçerli T.C. kimlik numarası zorunludur.
            </p>
          </div>
          <div className="grid gap-4">
            <label className="block text-sm font-semibold text-navy-950">
              Fatura unvanı / ad soyad
              <input
                required
                value={billingFullName}
                onChange={(event) => setBillingFullName(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-surface bg-surface-base px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
              />
            </label>
            <label className="block text-sm font-semibold text-navy-950">
              Fatura adresi
              <textarea
                required
                rows={3}
                value={billingAddress}
                onChange={(event) => setBillingAddress(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-border-surface bg-surface-base px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
              />
            </label>
            <label className="block text-sm font-semibold text-navy-950">
              T.C. kimlik no
              <input
                required
                value={billingTcNo}
                onChange={(event) =>
                  setBillingTcNo(event.target.value.replace(/\D/g, "").slice(0, 11))
                }
                inputMode="numeric"
                minLength={11}
                maxLength={11}
                pattern="[1-9][0-9]{10}"
                placeholder="11 haneli T.C. kimlik no"
                className="mt-1.5 w-full rounded-xl border border-border-surface bg-surface-base px-4 py-3 text-sm outline-none ring-secondary/30 focus:ring-2"
              />
            </label>
          </div>
        </section>

        <fieldset className="space-y-3 rounded-[1.5rem] border border-border-surface bg-white p-5 shadow-sm sm:p-6">
          <legend className="px-1 text-sm font-semibold text-navy-950">Sözleşmeler</legend>
          <label className="flex items-start gap-3 text-sm leading-6 text-navy-900">
            <input
              type="checkbox"
              required
              checked={distanceSalesAccepted}
              onChange={(event) => setDistanceSalesAccepted(event.target.checked)}
              className="mt-1 size-4 rounded border-border-surface text-document-primary"
            />
            <span>
              <Link
                href="/mesafeli-satis-sozlesmesi"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-document-primary underline"
              >
                Mesafeli Satış Sözleşmesi
              </Link>
              &apos;ni okudum ve kabul ediyorum.
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-navy-900">
            <input
              type="checkbox"
              required
              checked={preInformationAccepted}
              onChange={(event) => setPreInformationAccepted(event.target.checked)}
              className="mt-1 size-4 rounded border-border-surface text-document-primary"
            />
            <span>
              <Link
                href="/teslimat-ve-iade-sartlari"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-document-primary underline"
              >
                Ön Bilgilendirme / Teslimat ve İade
              </Link>{" "}
              koşullarını okudum ve kabul ediyorum.
            </span>
          </label>
          <label className="flex items-start gap-3 text-sm leading-6 text-navy-900">
            <input
              type="checkbox"
              required
              checked={kvkkAccepted}
              onChange={(event) => setKvkkAccepted(event.target.checked)}
              className="mt-1 size-4 rounded border-border-surface text-document-primary"
            />
            <span>
              <Link
                href="/kvkk"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-document-primary underline"
              >
                KVKK Aydınlatma Metni
              </Link>
              &apos;ni okudum ve anladım.
            </span>
          </label>
        </fieldset>

        {error ? (
          <p role="alert" className="rounded-xl bg-primary/10 px-3 py-2 text-sm text-primary">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting || studentsLoading}
          className="inline-flex w-full items-center justify-center rounded-full bg-primary px-5 py-3.5 text-sm font-bold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "PayTR açılıyor…" : "Ödemeye geç"}
        </button>
        <Link
          href={FENNEC_PRODUCT_PATH}
          className="block text-center text-sm font-semibold text-document-primary hover:underline"
        >
          Ürüne geri dön
        </Link>
      </div>

      <aside className="h-fit space-y-4 rounded-[1.5rem] border border-border-surface bg-surface-section p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-secondary">Sipariş özeti</p>
        <h2 className="text-lg font-bold text-navy-950">Fennec Duko Kiti</h2>
        <p className="text-sm text-muted">Fiziksel kit + 4 haftalık hibrit STEM atölyesi</p>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-navy-950">Kit seçimi</legend>
          {(Object.keys(FENNEC_KIT_VARIANTS) as FennecKitVariantId[]).map((variantId) => {
            const variant = FENNEC_KIT_VARIANTS[variantId];
            return (
              <label
                key={variantId}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border-surface bg-white px-3 py-3 text-sm"
              >
                <span className="flex items-center gap-2 font-medium text-navy-950">
                  <input
                    type="radio"
                    name="kitVariant"
                    checked={kitVariant === variantId}
                    onChange={() => setKitVariant(variantId)}
                  />
                  {variant.label}
                </span>
                <span className="font-bold text-navy-950">
                  {formatTryCentsDisplay(variant.amountTryCents)}
                </span>
              </label>
            );
          })}
        </fieldset>

        <div className="flex items-end justify-between border-t border-border-surface pt-4">
          <span className="text-sm font-semibold text-muted">Toplam</span>
          <span className="text-2xl font-black text-navy-950">
            {formatTryCentsDisplay(amountTryCents)}
          </span>
        </div>
      </aside>
    </form>
  );
}
