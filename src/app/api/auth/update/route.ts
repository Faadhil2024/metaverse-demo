import { NextResponse } from "next/server";
import { toPublic, updateAccount, type Tier } from "@/lib/accounts";

const TIERS: Tier[] = ["trial", "starter", "studio", "gallery", "archive"];

// Demo only: trusts the email in the body. There is no real session/auth.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim();
  const patch = body?.patch ?? {};
  if (!email) return NextResponse.json({ error: "Missing email." }, { status: 400 });

  const clean: Parameters<typeof updateAccount>[1] = {};
  if (typeof patch.cardOnFile === "boolean") clean.cardOnFile = patch.cardOnFile;
  if (patch.tier === null || TIERS.includes(patch.tier)) clean.tier = patch.tier;
  if (patch.status === "active" || patch.status === "canceled") clean.status = patch.status;
  if (patch.role === "buyer" || patch.role === "seller") clean.role = patch.role;
  if (typeof patch.trialStartDate === "string" || patch.trialStartDate === null) clean.trialStartDate = patch.trialStartDate;

  const account = await updateAccount(email, clean);
  if (!account) return NextResponse.json({ error: "Account not found." }, { status: 404 });
  return NextResponse.json({ account: toPublic(account) });
}
