"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { createSupabaseBrowserClient } from "@/infrastructure/supabase/create-browser-client";
import { mapAuthQueryErrorToTurkish, AUTH_HASH_ERROR_EVENT } from "@/shared/utils/auth-errors";
import { sanitizeParentAuthNextPath } from "@/shared/utils/auth-redirect";
import { SESSION_CHANGED_EVENT } from "@/shared/utils/session-events";

function sanitizeRedirectPath(path: string | null): string {
  return sanitizeParentAuthNextPath(path);
}

function cleanUrlHash(): string {
  const url = new URL(window.location.href);
  url.hash = "";
  const next = `${url.pathname}${url.search}`;
  window.history.replaceState(null, "", next);
  return next;
}

function parseHashParams(): URLSearchParams | null {
  const raw = window.location.hash.slice(1);
  if (!raw) {
    return null;
  }

  return new URLSearchParams(raw);
}

function isRecoveryTarget(input: {
  hashType: string | null;
  nextPath: string | null;
  pathname: string;
}): boolean {
  if (input.hashType === "recovery") {
    return true;
  }
  if (input.nextPath?.startsWith("/sifre-yenile")) {
    return true;
  }
  if (input.pathname === "/sifre-yenile" || input.pathname === "/sifremi-unuttum") {
    return true;
  }
  return false;
}

export function AuthHashHandler() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const client = createSupabaseBrowserClient();
    if (!client) {
      return;
    }

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));
        if (pathname !== "/sifre-yenile") {
          router.replace("/sifre-yenile");
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [pathname, router]);

  useEffect(() => {
    const hashParams = parseHashParams();
    if (!hashParams) {
      return;
    }

    const hashError = hashParams.get("error");
    const hashErrorCode = hashParams.get("error_code");
    const hashErrorDescription = hashParams.get("error_description");

    if (hashError || hashErrorCode || hashErrorDescription) {
      const message =
        mapAuthQueryErrorToTurkish(hashErrorCode) ??
        mapAuthQueryErrorToTurkish(hashError) ??
        mapAuthQueryErrorToTurkish("auth") ??
        "E-posta onayı tamamlanamadı.";

      sessionStorage.setItem("d2p_auth_hash_error", message);
      cleanUrlHash();
      window.dispatchEvent(new Event(AUTH_HASH_ERROR_EVENT));

      if (pathname === "/login" || pathname === "/register" || pathname === "/sifremi-unuttum") {
        router.refresh();
      }

      return;
    }

    if (!window.location.hash.includes("access_token")) {
      return;
    }

    const client = createSupabaseBrowserClient();
    if (!client) {
      return;
    }

    void client.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error("[auth-hash-handler]", error.message);
        return;
      }

      if (!data.session) {
        return;
      }

      const url = new URL(window.location.href);
      const hashType = hashParams.get("type");
      const queryNext = url.searchParams.get("next");
      const recovery = isRecoveryTarget({
        hashType,
        nextPath: queryNext,
        pathname,
      });
      const nextPath = recovery ? "/sifre-yenile" : sanitizeRedirectPath(queryNext);
      cleanUrlHash();
      window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));

      if (
        recovery ||
        pathname === "/login" ||
        pathname === "/register" ||
        pathname === "/" ||
        pathname === "/sifremi-unuttum" ||
        pathname === "/auth/callback"
      ) {
        router.replace(nextPath);
      } else {
        router.refresh();
      }
    });
  }, [pathname, router]);

  return null;
}
