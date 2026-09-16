import { NextResponse } from "next/server";
import { createShowcase, deleteShowcase, listShowcases } from "@/lib/showcases";
import { findAccount } from "@/lib/accounts";
import { MAX_SHOWCASES, MIN_PRICE } from "@/lib/account-types";
import { showcaseCategories } from "@/lib/showcase-types";

const MAX_IMAGE_CHARS = 1_500_000; // ~1.1 MB data URL — images are resized client-side

export async function GET() {
  return NextResponse.json({ showcases: await listShowcases() });
}

// Demo only: identifies the seller by email in the body (no real session).
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const ownerEmail = String(body?.ownerEmail ?? "").trim();
  const title = String(body?.title ?? "").trim();
  const tagline = String(body?.tagline ?? "").trim().slice(0, 80);
  const price = Number(body?.price);
  const category = String(body?.category ?? "Other");
  const story = String(body?.story ?? "").trim();
  const image = String(body?.image ?? "");
  const displayMode = body?.displayMode === "rotate" ? "rotate" : "still";

  const account = await findAccount(ownerEmail);
  if (!account || account.role !== "seller") return NextResponse.json({ error: "Only entrepreneur accounts can publish showcases." }, { status: 403 });
  if (account.status === "canceled") return NextResponse.json({ error: "Your account is read-only. Reactivate to publish." }, { status: 403 });
  if (!account.trialStartDate && !account.cardOnFile) return NextResponse.json({ error: "Claim your free trial to start publishing." }, { status: 403 });
  if (!title) return NextResponse.json({ error: "Give your product a name." }, { status: 400 });
  if (!Number.isFinite(price) || price < MIN_PRICE) return NextResponse.json({ error: `Price must be at least $${MIN_PRICE}.` }, { status: 400 });
  if (story.length < 10) return NextResponse.json({ error: "Write a short story for your product." }, { status: 400 });
  if (!image.startsWith("data:image/")) return NextResponse.json({ error: "Upload a product photo first." }, { status: 400 });
  if (image.length > MAX_IMAGE_CHARS) return NextResponse.json({ error: "That image is too large. Try a smaller photo." }, { status: 413 });

  const mine = (await listShowcases()).filter((s) => s.ownerEmail.toLowerCase() === account.email.toLowerCase());
  if (mine.length >= MAX_SHOWCASES) return NextResponse.json({ error: `You can publish up to ${MAX_SHOWCASES} showcases. Remove one to add another.` }, { status: 409 });

  const showcase = await createShowcase({
    ownerEmail: account.email,
    ownerName: account.name,
    title,
    tagline,
    price: Math.round(price * 100) / 100,
    category: (showcaseCategories as readonly string[]).includes(category) ? category : "Other",
    story,
    image,
    displayMode,
  });
  return NextResponse.json({ showcase }, { status: 201 });
}

export async function DELETE(request: Request) {
  const body = await request.json().catch(() => null);
  const ok = await deleteShowcase(String(body?.id ?? ""), String(body?.ownerEmail ?? ""));
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Showcase not found." }, { status: 404 });
}
