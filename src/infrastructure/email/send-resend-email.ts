import "server-only";

import { invokeSupabaseEdgeFunction } from "@/infrastructure/email/send-instructor-email-via-edge";
import {
  getResendFromAddress,
  isResendConfigured,
  postResendEmail,
  type ResendSendResult,
} from "@/infrastructure/email/resend-config";

/**
 * Send via Vercel RESEND_API_KEY when present; on failure (or missing key)
 * fall back to the Supabase Edge Function which already has Resend secrets.
 */
export async function sendResendEmail(input: {
  to: string;
  subject: string;
  html: string;
}): Promise<ResendSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();

  if (apiKey) {
    try {
      return await postResendEmail({
        apiKey,
        to: input.to,
        subject: input.subject,
        html: input.html,
      });
    } catch (error) {
      console.error(
        "[sendResendEmail] host Resend failed; falling back to edge",
        error instanceof Error ? error.message : error,
      );
    }
  } else {
    console.warn(
      "[sendResendEmail] RESEND_API_KEY missing on app host; falling back to send-transactional-email edge",
    );
  }

  await invokeSupabaseEdgeFunction<{ ok?: boolean }>("send-transactional-email", {
    to: input.to,
    subject: input.subject,
    html: input.html,
  });

  return { id: `edge-${Date.now()}` };
}

export { getResendFromAddress, isResendConfigured };
