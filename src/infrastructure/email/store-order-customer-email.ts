import { formatTryCentsDisplay } from "@/core/domain/payment";
import { EMAIL_LOGO_URL } from "@/shared/constants/email-brand";
import { SITE_URL } from "@/shared/constants/site";

const BRAND_PRIMARY = "#2563eb";
const LOGO_URL = EMAIL_LOGO_URL;
const FOOTER_TEXT = "© 2025 D2P Academy | ATH Mühendislik";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function emailLayout(content: string): string {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>D2P Academy</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
          <tr>
            <td style="padding:28px 24px 12px;text-align:center;background:linear-gradient(180deg,#eff6ff 0%,#ffffff 100%);">
              <img src="${LOGO_URL}" alt="D2P Academy" width="160" style="display:block;margin:0 auto 12px;max-width:160px;height:auto;" />
            </td>
          </tr>
          <tr>
            <td style="padding:8px 28px 28px;">
              ${content}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px;background-color:#f1f5f9;border-top:1px solid #e2e8f0;text-align:center;">
              <p style="margin:0;font-size:12px;line-height:1.6;color:#64748b;">${FOOTER_TEXT}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildStoreOrderCustomerEmail(input: {
  orderNumber: string;
  productTitle: string;
  quantity: number;
  amountTryCents: number;
  customerName: string;
  hasDigitalCourse: boolean;
}): { subject: string; html: string } {
  const magazaUrl = `${SITE_URL.replace(/\/$/, "")}/magaza`;
  const kitBlock = input.hasDigitalCourse
    ? `<div style="margin:20px 0;padding:16px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;">
        <p style="margin:0 0 8px;font-size:15px;font-weight:bold;color:#065f46;">Dijital eğitim aktivasyonu</p>
        <p style="margin:0;font-size:14px;line-height:1.6;color:#047857;">
          Siparişiniz hesabınıza bağlandı. Kutu elinize ulaştığında içindeki
          <strong>D2P-XXXX-XXXX</strong> aktivasyon kodunu aynı hesapla mağaza sayfasından girin;
          müfredat adımları açılır. Ayrı bir “satın alma kodu” gönderilmez — kutudaki kod yeterlidir.
        </p>
        <p style="margin:12px 0 0;">
          <a href="${escapeHtml(magazaUrl)}" style="display:inline-block;padding:10px 16px;border-radius:999px;background:${BRAND_PRIMARY};color:#ffffff;text-decoration:none;font-size:13px;font-weight:bold;">Mağazaya git</a>
        </p>
      </div>`
    : "";

  const content = `
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#0f172a;">Siparişiniz alındı</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
      Merhaba ${escapeHtml(input.customerName)}, ödemeniz başarıyla tamamlandı. Siparişiniz kargoya hazırlanıyor.
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;margin-bottom:8px;">
      <tr>
        <td style="padding:12px 16px;background-color:#eff6ff;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:bold;color:${BRAND_PRIMARY};">Sipariş no</td>
        <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;color:#334155;">${escapeHtml(input.orderNumber)}</td>
      </tr>
      <tr>
        <td style="padding:12px 16px;background-color:#eff6ff;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:bold;color:${BRAND_PRIMARY};">Ürün</td>
        <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:14px;color:#334155;">${escapeHtml(input.productTitle)}${input.quantity > 1 ? ` ×${input.quantity}` : ""}</td>
      </tr>
      <tr>
        <td style="padding:12px 16px;background-color:#eff6ff;font-size:13px;font-weight:bold;color:${BRAND_PRIMARY};">Tutar</td>
        <td style="padding:12px 16px;font-size:14px;color:#334155;">${escapeHtml(formatTryCentsDisplay(input.amountTryCents))}</td>
      </tr>
    </table>
    ${kitBlock}
    <p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:#64748b;">
      Sorularınız için yanıtlayarak bize yazabilirsiniz.
    </p>
  `;

  return {
    subject: `Siparişiniz alındı — ${input.orderNumber}`,
    html: emailLayout(content),
  };
}

export async function sendStoreOrderCustomerEmail(
  to: string,
  input: Parameters<typeof buildStoreOrderCustomerEmail>[0],
): Promise<{ id: string }> {
  const { sendResendEmail } = await import("@/infrastructure/email/send-resend-email");
  const built = buildStoreOrderCustomerEmail(input);
  return sendResendEmail({
    to,
    subject: built.subject,
    html: built.html,
  });
}
