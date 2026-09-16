import { NextResponse } from "next/server";
import { findAccount, toPublic } from "@/lib/accounts";
import { escapeHtml, sendNotification } from "@/lib/email";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim();
  const password = String(body?.password ?? "");

  const account = await findAccount(email);
  if (!account) {
    return NextResponse.json({ error: "No account found with that email. Please sign up first." }, { status: 404 });
  }
  if (account.password !== password) {
    return NextResponse.json({ error: "Incorrect password. Please try again." }, { status: 401 });
  }

  void sendNotification(
    `Login: ${account.name} (${account.email}) as ${account.role}`,
    `<p><strong>Login</strong></p><p>${escapeHtml(account.name)} &lt;${escapeHtml(account.email)}&gt; logged in as <strong>${account.role}</strong>.</p><p>${new Date().toUTCString()}</p>`,
  );

  return NextResponse.json({ account: toPublic(account) });
}
