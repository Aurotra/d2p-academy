import type { Metadata } from "next";
import { Suspense } from "react";

import { ForgotPasswordForm } from "@/presentation/components/auth/forgot-password-form";
import { NO_INDEX_METADATA } from "@/shared/seo/metadata";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Şifremi Unuttum",
  description: "D2P Academy veli ve eğitmen şifre sıfırlama.",
};

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-muted">Yükleniyor...</div>}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
