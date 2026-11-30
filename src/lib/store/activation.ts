import type { Product } from "@/core/domain/store";

export const ACTIVATION_CODE_REGEX = /^D2P-[A-Z0-9]{4,}-[A-Z0-9]{4,}$/;

export const ACTIVATION_STORAGE_KEY = "d2p_activated_kits";

export const ACTIVATION_UPDATED_EVENT = "d2p-activation-updated";

export interface ActivatedKitProgress {
  activatedAt: string;
  completedSteps: number[];
}

export type ActivatedKitsMap = Record<string, ActivatedKitProgress>;

export type ActivationCode = string;

/** Shown in the activation modal as quick-fill helpers (must exist in DB seed). */
export const TEST_ACTIVATION_CODES: readonly ActivationCode[] = ["D2P-DEMO-STEM"];

export type ActivationResult =
  | {
      ok: true;
      code: ActivationCode;
      primarySlug: string;
      unlockedSlugs: readonly string[];
      alreadyActivated: boolean;
      unlockedBundleChildren: boolean;
    }
  | {
      ok: false;
      error: string;
      authRequired?: boolean;
    };

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function normalizeActivationCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function readActivatedKits(): ActivatedKitsMap {
  if (!isBrowser()) {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(ACTIVATION_STORAGE_KEY);
    if (!raw) {
      return {};
    }

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const result: ActivatedKitsMap = {};
    for (const [slug, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== "object" || Array.isArray(value)) {
        continue;
      }
      const record = value as Record<string, unknown>;
      const activatedAt = typeof record.activatedAt === "string" ? record.activatedAt : "";
      const completedSteps = Array.isArray(record.completedSteps)
        ? record.completedSteps.filter((step): step is number => typeof step === "number")
        : [];
      if (!activatedAt) {
        continue;
      }
      result[slug] = { activatedAt, completedSteps };
    }
    return result;
  } catch {
    return {};
  }
}

export function writeActivatedKits(map: ActivatedKitsMap): void {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(ACTIVATION_STORAGE_KEY, JSON.stringify(map));
  window.dispatchEvent(new Event(ACTIVATION_UPDATED_EVENT));
}

export function mergeActivatedKits(remote: ActivatedKitsMap): ActivatedKitsMap {
  const local = readActivatedKits();
  const next: ActivatedKitsMap = { ...local };

  for (const [slug, progress] of Object.entries(remote)) {
    const existing = next[slug];
    if (!existing) {
      next[slug] = progress;
      continue;
    }
    const mergedSteps = [...new Set([...existing.completedSteps, ...progress.completedSteps])].sort(
      (left, right) => left - right,
    );
    next[slug] = {
      activatedAt:
        existing.activatedAt <= progress.activatedAt ? existing.activatedAt : progress.activatedAt,
      completedSteps: mergedSteps,
    };
  }

  writeActivatedKits(next);
  return next;
}

export function isKitActivated(slug: string, map?: ActivatedKitsMap): boolean {
  const source = map ?? readActivatedKits();
  return Boolean(source[slug]);
}

export function getCompletedSteps(slug: string, map?: ActivatedKitsMap): number[] {
  const source = map ?? readActivatedKits();
  return source[slug]?.completedSteps ?? [];
}

function applyUnlockLocally(
  unlockedSlugs: readonly string[],
  alreadyActivated: boolean,
): ActivatedKitsMap {
  const current = readActivatedKits();
  const now = new Date().toISOString();
  const next: ActivatedKitsMap = { ...current };
  for (const slug of unlockedSlugs) {
    const existing = next[slug];
    next[slug] = {
      activatedAt: existing?.activatedAt ?? now,
      completedSteps: existing?.completedSteps ?? [],
    };
  }
  writeActivatedKits(next);
  void alreadyActivated;
  return next;
}

/** Client-only format check (server validates against DB). */
export function validateActivationCodeFormat(rawCode: string): ActivationResult | null {
  const code = normalizeActivationCode(rawCode);
  if (!ACTIVATION_CODE_REGEX.test(code)) {
    return {
      ok: false,
      error:
        "Geçersiz kod formatı. Lütfen kutu üzerindeki kodu D2P-XXXX-XXXX formatında (yalnızca büyük harf ve rakam) giriniz.",
    };
  }
  return null;
}

/**
 * Redeem via API (account-bound). Falls back message if offline/unauthenticated.
 * localStorage is updated as a cache after success.
 */
export async function activateCode(rawCode: string): Promise<ActivationResult> {
  const formatError = validateActivationCodeFormat(rawCode);
  if (formatError) {
    return formatError;
  }

  const code = normalizeActivationCode(rawCode);

  try {
    const response = await fetch("/api/v1/store/activation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const payload = (await response.json().catch(() => null)) as
      | {
          error?: string;
          code?: string;
          data?: {
            code: string;
            primarySlug: string;
            unlockedSlugs: string[];
            alreadyActivated: boolean;
            unlockedBundleChildren: boolean;
            kits?: ActivatedKitsMap;
          };
        }
      | null;

    if (response.status === 401) {
      return {
        ok: false,
        authRequired: true,
        error: payload?.error ?? "Kit aktivasyonu için giriş yapmalısınız.",
      };
    }

    if (!response.ok || !payload?.data) {
      return {
        ok: false,
        error: payload?.error ?? "Aktivasyon tamamlanamadı.",
      };
    }

    if (payload.data.kits) {
      mergeActivatedKits(payload.data.kits);
    } else {
      applyUnlockLocally(payload.data.unlockedSlugs, payload.data.alreadyActivated);
    }

    return {
      ok: true,
      code: payload.data.code || code,
      primarySlug: payload.data.primarySlug,
      unlockedSlugs: payload.data.unlockedSlugs,
      alreadyActivated: payload.data.alreadyActivated,
      unlockedBundleChildren: payload.data.unlockedBundleChildren,
    };
  } catch {
    return {
      ok: false,
      error: "Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.",
    };
  }
}

export async function fetchRemoteKitProgress(): Promise<ActivatedKitsMap | null> {
  try {
    const response = await fetch("/api/v1/store/activation", { method: "GET" });
    if (response.status === 401) {
      return null;
    }
    if (!response.ok) {
      return null;
    }
    const payload = (await response.json()) as { data?: { kits?: ActivatedKitsMap } };
    if (!payload.data?.kits) {
      return null;
    }
    return mergeActivatedKits(payload.data.kits);
  } catch {
    return null;
  }
}

export function toggleCurriculumStepLocal(
  slug: string,
  step: number,
  totalSteps: number,
): ActivatedKitProgress | null {
  if (!Number.isFinite(step) || step < 1 || step > totalSteps) {
    return null;
  }

  const current = readActivatedKits();
  const existing = current[slug];
  if (!existing) {
    return null;
  }

  const completed = new Set(existing.completedSteps);
  if (completed.has(step)) {
    completed.delete(step);
  } else {
    completed.add(step);
  }

  const updated: ActivatedKitProgress = {
    activatedAt: existing.activatedAt,
    completedSteps: Array.from(completed).sort((left, right) => left - right),
  };

  writeActivatedKits({
    ...current,
    [slug]: updated,
  });

  return updated;
}

/** Optimistic local toggle + server sync. */
export async function toggleCurriculumStep(
  slug: string,
  step: number,
  totalSteps: number,
): Promise<ActivatedKitProgress | null> {
  const updated = toggleCurriculumStepLocal(slug, step, totalSteps);
  if (!updated) {
    return null;
  }

  try {
    const response = await fetch("/api/v1/store/activation", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productSlug: slug,
        completedSteps: updated.completedSteps,
      }),
    });

    if (!response.ok) {
      return updated;
    }

    const payload = (await response.json()) as {
      data?: { progress?: ActivatedKitProgress };
    };
    if (payload.data?.progress) {
      const current = readActivatedKits();
      writeActivatedKits({
        ...current,
        [slug]: payload.data.progress,
      });
      return payload.data.progress;
    }
  } catch {
    /* keep optimistic local state */
  }

  return updated;
}

export function curriculumProgressPercent(product: Product, completedSteps: number[]): number {
  const total = product.educationIntegration.curriculumPreview.length;
  if (total === 0) {
    return 0;
  }
  const done = completedSteps.filter((step) => step >= 1 && step <= total).length;
  return Math.round((done / total) * 100);
}
