import type { Metadata } from "next";

import { UpdatePasswordForm } from "@/presentation/components/auth/update-password-form";
import { NO_INDEX_METADATA } from "@/shared/seo/metadata";

export const metadata: Metadata = {
  ...NO_INDEX_METADATA,
  title: "Yeni Şifre Belirle",
  description: "D2P Academy hesap şifresi yenileme.",
};

export default function UpdatePasswordPage() {
  return <UpdatePasswordForm />;
}
