"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { createSupabaseBrowserClient } from "@/infrastructure/supabase/create-browser-client";
import { AuthShell } from "@/presentation/components/auth/auth-shell";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";

export function UpdatePasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    const client = createSupabaseBrowserClient();
    if (!client) {
      setSessionReady(true);
      setHasSession(false);
      return;
    }

    let cancelled = false;
    void client.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setHasSession(Boolean(data.session));
      setSessionReady(true);
    });

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        setHasSession(Boolean(session));
        setSessionReady(true);
      }
      if (event === "SIGNED_OUT") {
        setHasSession(false);
      }
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Yeni şifre en az 6 karakter olmalı.");
      return;
    }
    if (password !== confirm) {
      setError("Şifreler eşleşmiyor.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/v1/auth/update-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "Şifre güncellenemedi.");
      }
      router.replace("/login?reset=1");
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthShell
      title="Yeni Şifre Belirle"
      subtitle="E-postadaki bağlantıdan geldikten sonra burada yeni şifrenizi yazın."
      footerText="Vazgeçip girişe dön"
      footerHref="/login"
      footerLinkLabel="Veli Girişi"
    >
      {!sessionReady ? (
        <p className="text-center text-sm text-muted">Oturum kontrol ediliyor…</p>
      ) : !hasSession ? (
        <div className="space-y-4">
          <div
            className="rounded-2xl border-2 border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-950"
            role="alert"
          >
            <p className="font-bold">Bağlantı geçersiz veya süresi dolmuş</p>
            <p className="mt-2">
              Şifre değiştirmek için e-postadaki sıfırlama linkine yeniden tıklayın. Link bir kez
              kullanılır; gerekirse yeni mail isteyin.
            </p>
          </div>
          <Link
            href="/sifremi-unuttum"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-document-primary px-5 text-sm font-bold text-white"
          >
            Yeni sıfırlama maili iste
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Yeni şifre"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="En az 6 karakter"
            minLength={6}
            required
          />
          <Input
            label="Yeni şifre (tekrar)"
            name="password_confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            placeholder="Aynı şifreyi yazın"
            minLength={6}
            required
          />

          {error ? (
            <div
              className="rounded-2xl border-2 border-red-300 bg-red-50 px-5 py-4 text-sm leading-6 text-red-800"
              role="alert"
            >
              <p className="font-bold text-red-900">Güncellenemedi</p>
              <p className="mt-2">{error}</p>
            </div>
          ) : null}

          <Button type="submit" variant="primary" disabled={isLoading} className="w-full">
            {isLoading ? "Kaydediliyor..." : "Şifreyi kaydet"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
