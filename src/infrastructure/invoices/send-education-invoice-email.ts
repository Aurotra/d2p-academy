import "server-only";

import { postResendEmail } from "@/infrastructure/email/resend-config";

export async function sendEducationInvoiceEmail(input: {
  to: string;
  parentName: string;
  batchLabel: string | null;
  fileName: string;
  pdfBase64: string;
}): Promise<string> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("Fatura eki göndermek için sunucuda RESEND_API_KEY tanımlı olmalı.");
  }

  const training = input.batchLabel?.trim();
  const subject = training
    ? `D2P Academy eğitim faturanız — ${training}`
    : "D2P Academy eğitim faturanız";

  const html = `
    <p>Merhaba ${escapeHtml(input.parentName)},</p>
    <p>${
      training
        ? `${escapeHtml(training)} eğitiminize ait faturanız ektedir.`
        : "Eğitiminize ait faturanız ektedir."
    }</p>
    <p>Dosyayı bu e-postanın ekinden indirebilirsiniz. Aynı fatura veli panelinizde de görünür.</p>
    <p>D2P Academy</p>
  `;

  const result = await postResendEmail({
    apiKey,
    to: input.to,
    subject,
    html,
    attachments: [{ filename: input.fileName, content: input.pdfBase64 }],
  });

  return result.id;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
