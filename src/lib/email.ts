import { Resend } from "resend";

export const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL ?? "Endofreaktech@gmail.com";
const FROM = process.env.RESEND_FROM ?? "Metaverse Demo <onboarding@resend.dev>";

// Sends an email via Resend. Never throws: a missing key or a provider error
// must not break signup/login for a demo.
export async function sendEmail(to: string, subject: string, html: string, replyTo?: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn(`[email] RESEND_API_KEY not set — skipped "${subject}" → ${to}`);
    return { skipped: true as const };
  }
  try {
    const { data, error } = await new Resend(key).emails.send({
      from: FROM,
      to,
      subject,
      html,
      ...(replyTo ? { replyTo } : {}),
    });
    if (error) {
      console.error("[email] Resend error", error);
      return { skipped: false as const, error: error.message };
    }
    return { skipped: false as const, id: data?.id };
  } catch (err) {
    console.error("[email] send failed", err);
    return { skipped: false as const, error: String(err) };
  }
}

export function sendNotification(subject: string, html: string, replyTo?: string) {
  return sendEmail(NOTIFY_EMAIL, subject, html, replyTo);
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
