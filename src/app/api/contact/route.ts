import { NextResponse } from "next/server";
import { escapeHtml, sendNotification } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const firstName = String(body?.firstName ?? "").trim();
  const lastName = String(body?.lastName ?? "").trim();
  const email = String(body?.email ?? "").trim();
  const inquiry = String(body?.inquiry ?? "").trim();
  const company = String(body?.company ?? "").trim();
  const country = String(body?.country ?? "").trim();
  const message = String(body?.message ?? "").trim();

  if (!firstName || !lastName) return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "That email address doesn't look right." }, { status: 400 });
  if (!inquiry) return NextResponse.json({ error: "Please choose a type of inquiry." }, { status: 400 });
  if (!country) return NextResponse.json({ error: "Please choose your country." }, { status: 400 });
  if (message.length < 10) return NextResponse.json({ error: "Please write a slightly longer message." }, { status: 400 });

  const rows = [
    ["Name", `${firstName} ${lastName}`],
    ["Email", email],
    ["Inquiry", inquiry],
    ["Company", company || "—"],
    ["Country", country],
  ]
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#666">${k}</td><td>${escapeHtml(v)}</td></tr>`)
    .join("");

  const result = await sendNotification(
    `Contact form: ${inquiry} — ${firstName} ${lastName}`,
    `<table>${rows}</table><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`,
    email,
  );

  if ("error" in result && result.error) {
    return NextResponse.json({ error: "We couldn't send your message right now. Please try again." }, { status: 502 });
  }
  return NextResponse.json({ ok: true, delivered: !result.skipped });
}
