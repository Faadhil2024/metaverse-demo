import { NextResponse } from "next/server";
import { findAccount, toPublic, updateAccount } from "@/lib/accounts";
import { TRIAL_DAYS } from "@/lib/account-types";
import { escapeHtml, sendEmail, sendNotification } from "@/lib/email";

// Demo only: no real card is charged. Called after the browser-side card
// validation succeeds. Starts the 7-day trial and emails "Authorization complete".
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim();
  const account = await findAccount(email);
  if (!account || account.role !== "seller") return NextResponse.json({ error: "Entrepreneur account not found." }, { status: 404 });
  if (account.trialStartDate) return NextResponse.json({ error: "Your trial has already been claimed." }, { status: 409 });

  const now = new Date();
  const ends = new Date(now.getTime() + TRIAL_DAYS * 86_400_000);
  const updated = await updateAccount(account.email, {
    trialStartDate: now.toISOString(),
    cardOnFile: true,
    tier: "trial",
    status: "active",
  });

  const first = escapeHtml(account.name.split(" ")[0]);
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;color:#14121a">
      <p style="font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#ff6b4a">Authorization complete</p>
      <h1 style="font-size:24px;margin:8px 0 16px">Your 7-day free trial is live, ${first}.</h1>
      <p>Your card was authorized successfully. No charge has been made.</p>
      <table style="margin:16px 0;font-size:14px">
        <tr><td style="padding:4px 16px 4px 0;color:#666">Plan</td><td>Free trial → Starter (10 GB)</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#666">Trial ends</td><td>${ends.toUTCString()}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#666">Charged today</td><td>$0.00</td></tr>
      </table>
      <p>You now have full access to the showcase builder. Publish up to 3 AR showcases, tell their stories, and set your prices.</p>
      <p style="font-size:12px;color:#888">This is a demo. No real payment is processed.</p>
    </div>`;

  void sendEmail(account.email, "Authorization complete — your free trial is live", html);
  void sendNotification(`Trial claimed: ${account.name} (${account.email})`, `<p>${escapeHtml(account.name)} claimed a ${TRIAL_DAYS}-day trial.</p>`);

  return NextResponse.json({ account: toPublic(updated!) });
}
