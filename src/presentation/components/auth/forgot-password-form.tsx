"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { AuthShell } from "@/presentation/components/auth/auth-shell";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { WhatsAppSupportLink } from "@/presentation/components/layout/whatsapp-support-widget";
import { mapAuthQueryErrorToTurkish } from "@/shared/utils/auth-errors";

export function ForgotPasswordForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const queryError = searchParams.get("error");
    if (queryError) {
      setError(
        mapAuthQueryErrorToTurkish(queryError) ??
          "Sıfırlama bağlantısı geçersiz veya süresi dolmuş. Yeni mail isteyin.",
      );
    }
  }, [searchParams]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/v1/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const payload = (await response.json()) as { error?: string; data?: { message?: string } };
      if (!response.ok) {
        throw new Error(payload.error ?? "İstek gönderilemedi.");
      }
      setSuccess(
        payload.data?.message ??
          "E-posta kayıtlıysa şifre sıfırlama bağlantısı gönderildi.",
      );
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthShell
      title="Şifremi Unuttum"
      subtitle="Kayıtlı veli veya eğitmen e-postanızı yazın; sıfırlama bağlantısı gönderelim."
      footerText="Şifrenizi hatırladınız mı?"
      footerHref="/login"
      footerLinkLabel="Veli Girişi"
    >
      {success ? (
        <div className="space-y-4">
          <div
            className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-5 py-4 text-sm leading-6 text-emerald-950"
            role="status"
          >
            <p className="font-bold">E-posta yola çıktı</p>
            <p className="mt-2">{success}</p>
          </div>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-document-primary px-5 text-sm font-bold text-white"
          >
            Giriş sayfasına dön
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="E-posta"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="ornek@okul.com"
            required
          />

          {error ? (
            <div
              className="rounded-2xl border-2 border-red-300 bg-red-50 px-5 py-4 text-sm leading-6 text-red-800"
              role="alert"
            >
              <p className="font-bold text-red-900">Gönderilemedi</p>
              <p className="mt-2">{error}</p>
            </div>
          ) : null}

          <Button type="submit" variant="primary" disabled={isLoading} className="w-full">
            {isLoading ? "Gönderiliyor..." : "Sıfırlama bağlantısı gönder"}
          </Button>
        </form>
      )}

      <p className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm leading-6 text-emerald-950">
        Mail gelmezse{" "}
        <WhatsAppSupportLink context="forgot-password">WhatsApp destek</WhatsAppSupportLink>
      </p>
    </AuthShell>
  );
}
