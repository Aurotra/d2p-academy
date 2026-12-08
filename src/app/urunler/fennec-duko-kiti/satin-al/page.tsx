import Link from "next/link";
import { redirect } from "next/navigation";

import { FennecCheckoutForm } from "@/presentation/components/fennec/fennec-checkout-form";
import { PublicPageShell } from "@/presentation/components/layout/public-page-shell";
import { createSupabaseServerClient } from "@/infrastructure/supabase/create-server-client";
import { createServiceRoleClient } from "@/infrastructure/supabase/create-service-role-client";
import {
  FENNEC_PRODUCT,
  FENNEC_PRODUCT_PATH,
} from "@/shared/constants/fennec-academy";
import { publicPageMetadata } from "@/shared/seo/metadata";

export const dynamic = "force-dynamic";

const loginHref = `/login?redirectTo=${encodeURIComponent(`${FENNEC_PRODUCT_PATH}/satin-al`)}`;

export const metadata = publicPageMetadata({
  title: `Satın Al — ${FENNEC_PRODUCT.title}`,
  description: `${FENNEC_PRODUCT.title} için çocuk profili, teslimat, fatura ve PayTR ödeme.`,
  path: `${FENNEC_PRODUCT_PATH}/satin-al`,
});

export default async function FennecCheckoutPage() {
  const sessionClient = await createSupabaseServerClient();
  if (!sessionClient) {
    redirect(loginHref);
  }

  const {
    data: { user },
  } = await sessionClient.auth.getUser();

  if (!user) {
    redirect(loginHref);
  }

  let buyerName = "";
  try {
    const serviceClient = createServiceRoleClient();
    const { data: profile } = await serviceClient
      .from("profiles")
      .select("full_name, role")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile || (profile.role !== "parent" && profile.role !== "admin")) {
      return (
        <PublicPageShell>
          <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
            <h1 className="text-2xl font-black text-navy-950">Veli hesabı gerekli</h1>
            <p className="mt-3 text-sm leading-6 text-muted">
              Fennec Duko kiti satın almak için veli hesabıyla giriş yapmalısınız.
            </p>
            <Link
              href={loginHref}
              className="mt-6 inline-flex font-semibold text-document-primary hover:underline"
            >
              Giriş yap
            </Link>
          </div>
        </PublicPageShell>
      );
    }

    buyerName = profile.full_name?.trim() || "";
  } catch {
    redirect(loginHref);
  }

  return (
    <PublicPageShell>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <nav aria-label="Sayfa yolu" className="mb-6 text-sm text-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link
                href={FENNEC_PRODUCT_PATH}
                className="font-semibold text-document-primary hover:underline"
              >
                {FENNEC_PRODUCT.title}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li className="font-medium text-navy-950">Satın al</li>
          </ol>
        </nav>
        <FennecCheckoutForm buyerName={buyerName} loginHref={loginHref} />
      </div>
    </PublicPageShell>
  );
}
