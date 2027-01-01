"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { Badge } from "@/presentation/components/ui/badge";
import { Button } from "@/presentation/components/ui/button";
import {
  DEFAULT_MAINTENANCE_MESSAGE,
  MAINTENANCE_MESSAGE_MAX_LENGTH,
  MAINTENANCE_PREVIEW_PATH,
} from "@/shared/constants/maintenance";

interface MaintenanceSettingsPayload {
  enabled: boolean;
  message: string;
}

export function AdminMaintenanceSettings() {
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState(DEFAULT_MAINTENANCE_MESSAGE);
  const [savedEnabled, setSavedEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/v1/admin/settings/maintenance");
      const payload = (await response.json()) as {
        data?: MaintenanceSettingsPayload;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "Bakım modu ayarı alınamadı.");
      }

      const nextEnabled = Boolean(payload.data?.enabled);
      setEnabled(nextEnabled);
      setSavedEnabled(nextEnabled);
      setMessage(payload.data?.message?.trim() || DEFAULT_MAINTENANCE_MESSAGE);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Yükleme hatası.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  async function persist(nextEnabled: boolean, nextMessage: string, successMessage: string) {
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/v1/admin/settings/maintenance", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: nextEnabled,
          message: nextMessage,
        }),
      });
      const payload = (await response.json()) as {
        data?: MaintenanceSettingsPayload;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "Bakım modu ayarı kaydedilemedi.");
      }

      const saved = Boolean(payload.data?.enabled);
      setEnabled(saved);
      setSavedEnabled(saved);
      setMessage(payload.data?.message?.trim() || DEFAULT_MAINTENANCE_MESSAGE);
      setSuccess(successMessage);
      return true;
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Kayıt hatası.");
      setEnabled(savedEnabled);
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggle() {
    const nextEnabled = !enabled;
    setEnabled(nextEnabled);
    await persist(
      nextEnabled,
      message,
      nextEnabled ? "Bakım çalışması modu açıldı." : "Bakım çalışması modu kapatıldı.",
    );
  }

  async function handleSaveMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await persist(enabled, message, "Bakım mesajı kaydedildi.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-950">Site Ayarları</h1>
          <p className="mt-1 text-sm text-muted">
            Bakım çalışması modunu açıp kapatın. Ayar veritabanında saklanır.
          </p>
        </div>
        <Badge tone={savedEnabled ? "navy" : "neutral"}>{savedEnabled ? "Aktif" : "Pasif"}</Badge>
      </div>

      {error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          {error}
        </div>
      ) : null}
      {success ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {success}
        </div>
      ) : null}

      <section className="rounded-[1.75rem] border border-border-surface bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-navy-950">Bakım Çalışması Modu</h2>
            <p className="mt-1 max-w-xl text-sm leading-6 text-muted">
              Açıkken ziyaretçiler sade bakım ekranını görür. Etkinlik kaydı, ödeme ve profil
              erişimi devam eder. Admin hesabınızla siteyi gezmeye devam edebilirsiniz.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            aria-label="Bakım Çalışması Modu"
            disabled={isLoading || isSaving}
            onClick={() => void handleToggle()}
            className={`relative inline-flex h-11 w-[4.5rem] shrink-0 items-center rounded-full transition ${
              enabled ? "bg-secondary" : "bg-slate-300"
            } disabled:opacity-60`}
          >
            <span
              className={`inline-block h-8 w-8 rounded-full bg-white shadow transition ${
                enabled ? "translate-x-8" : "translate-x-1.5"
              }`}
            />
          </button>
        </div>
      </section>

      <form
        onSubmit={(event) => void handleSaveMessage(event)}
        className="rounded-[1.75rem] border border-border-surface bg-white p-5 shadow-sm sm:p-6"
      >
        <label htmlFor="maintenance-message" className="text-sm font-semibold text-navy-950">
          Bakım mesajı
        </label>
        <textarea
          id="maintenance-message"
          value={message}
          maxLength={MAINTENANCE_MESSAGE_MAX_LENGTH}
          rows={5}
          disabled={isLoading || isSaving}
          onChange={(event) => setMessage(event.target.value)}
          className="mt-2 w-full rounded-xl border border-border-surface bg-white px-4 py-3 text-sm text-navy-950 placeholder:text-subtle focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
        />
        <p className="mt-2 text-xs text-subtle">
          {message.trim().length}/{MAINTENANCE_MESSAGE_MAX_LENGTH}
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button type="submit" disabled={isLoading || isSaving}>
            {isSaving ? "Kaydediliyor..." : "Mesajı kaydet"}
          </Button>
          <Link
            href={MAINTENANCE_PREVIEW_PATH}
            className="inline-flex min-h-11 items-center rounded-xl border border-border-surface px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-surface-section"
          >
            Bakım ekranını önizle
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-xl px-4 py-2 text-sm font-semibold text-document-primary hover:underline"
          >
            Siteyi gez
          </Link>
        </div>
      </form>
    </div>
  );
}
