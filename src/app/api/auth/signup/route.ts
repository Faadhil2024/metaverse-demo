import { NextResponse } from "next/server";
import { createAccount, toPublic, type Role } from "@/lib/accounts";
import { escapeHtml, sendNotification } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim();
  const password = String(body?.password ?? "");
  const role = body?.role as Role;

  if (!name) return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "That email address doesn't look right." }, { status: 400 });
  if (password.length < 6) return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  if (role !== "buyer" && role !== "seller") return NextResponse.json({ error: "Please choose a role." }, { status: 400 });

  const account = await createAccount({ name, email, password, role });
  if (!account) {
    return NextResponse.json({ error: "An account with that email already exists. Please log in." }, { status: 409 });
  }

  void sendNotification(
    `New signup: ${name} (${email}) as ${role}`,
    `<p><strong>New signup</strong></p><p>${escapeHtml(name)} &lt;${escapeHtml(email)}&gt; joined as <strong>${role}</strong>.</p><p>${new Date().toUTCString()}</p>`,
  );

  return NextResponse.json({ account: toPublic(account) }, { status: 201 });
}
