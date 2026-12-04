"use client";

import Link from "next/link";
import Script from "next/script";
import { useCallback, useRef } from "react";

import { buttonLinkClasses } from "@/presentation/components/ui/button";

declare global {
  interface Window {
    iFrameResize?: (options: Record<string, unknown>, selector: string) => void;
  }
}

interface PaytrCheckoutFrameProps {
  iframeUrl: string;
  nonce?: string;
  enrollHref: string;
}

export function PaytrCheckoutFrame({ iframeUrl, nonce, enrollHref }: PaytrCheckoutFrameProps) {
  const startedRef = useRef(false);

  const startResize = useCallback(() => {
    if (startedRef.current || typeof window.iFrameResize !== "function") {
      return;
    }
    startedRef.current = true;
    window.iFrameResize({}, "#paytriframe");
  }, []);

  return (
    <>
      <iframe
        id="paytriframe"
        title="PayTR güvenli ödeme"
        src={iframeUrl}
        allow="payment *; publickey-credentials-get *"
        frameBorder={0}
        scrolling="no"
        className="mt-6 min-h-[720px] w-full rounded-2xl border border-border-surface"
        style={{ width: "100%" }}
      />
      <p className="mt-4 text-sm text-muted">
        Form geçersiz görünürse sayfayı yenilemeyin; yeni ödeme başlatın.
      </p>
      <Link href={enrollHref} className={`${buttonLinkClasses("outline")} mt-3 min-h-[44px] w-full`}>
        Yeni ödeme başlat
      </Link>
      <Script
        src="https://www.paytr.com/js/iframeResizer.min.js?v2"
        strategy="afterInteractive"
        nonce={nonce}
        onLoad={startResize}
      />
    </>
  );
}
