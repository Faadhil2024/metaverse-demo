import { NextResponse } from "next/server";
import { findAccount } from "@/lib/accounts";
import { PLATFORM_FEE } from "@/lib/account-types";
import { getShowcase } from "@/lib/showcases";
import { createOrder, listOrdersForSeller } from "@/lib/orders";
import { formatPrice } from "@/lib/showcase-types";
import { escapeHtml, sendEmail, sendNotification } from "@/lib/email";
import type { PaymentMethod } from "@/lib/order-types";

const METHODS: PaymentMethod[] = ["visa", "mastercard", "paypal"];

// Seller's sales. Demo only: identifies the seller by query email (no real session).
export async function GET(request: Request) {
  const sellerEmail = new URL(request.url).searchParams.get("sellerEmail") ?? "";
  if (!sellerEmail) return NextResponse.json({ error: "Missing sellerEmail." }, { status: 400 });
  return NextResponse.json({ orders: await listOrdersForSeller(sellerEmail) });
}

// Demo only: no real payment is processed and no card data is accepted here —
// only the last 4 digits for the receipt. Card validation happens in the browser.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const buyerEmail = String(body?.buyerEmail ?? "").trim();
  const showcaseId = String(body?.showcaseId ?? "");
  const method = body?.method as PaymentMethod;
  const cardLast4 = /^\d{4}$/.test(String(body?.cardLast4 ?? "")) ? String(body.cardLast4) : null;

  const buyer = await findAccount(buyerEmail);
  if (!buyer) return NextResponse.json({ error: "Please log in to complete your purchase." }, { status: 401 });
  if (!METHODS.includes(method)) return NextResponse.json({ error: "Choose a payment method." }, { status: 400 });
  if (method !== "paypal" && !cardLast4) return NextResponse.json({ error: "Card details are incomplete." }, { status: 400 });

  const showcase = await getShowcase(showcaseId);
  if (!showcase) return NextResponse.json({ error: "This showcase no longer exists." }, { status: 404 });
  if (showcase.ownerEmail.toLowerCase() === buyer.email.toLowerCase()) {
    return NextResponse.json({ error: "You can't buy your own showcase." }, { status: 400 });
  }

  const fee = Math.round(showcase.price * PLATFORM_FEE * 100) / 100;
  const order = await createOrder({
    showcaseId: showcase.id,
    showcaseTitle: showcase.title,
    showcaseImage: showcase.image,
    sellerEmail: showcase.ownerEmail,
    sellerName: showcase.ownerName,
    buyerEmail: buyer.email,
    buyerName: buyer.name,
    price: showcase.price,
    fee,
    sellerReceives: Math.round((showcase.price - fee) * 100) / 100,
    method,
    cardLast4,
  });

  const methodLabel = method === "paypal" ? "PayPal" : `${method === "visa" ? "Visa" : "Mastercard"} •••• ${cardLast4}`;
  const wrap = (inner: string) => `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;color:#14121a">${inner}<p style="font-size:12px;color:#888">This is a demo. No real payment was processed.</p></div>`;

  void sendEmail(
    buyer.email,
    `Authorization complete — ${showcase.title} (${order.reference})`,
    wrap(`
      <p style="font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#ff6b4a">Authorization complete</p>
      <h1 style="font-size:24px;margin:8px 0 16px">Thank you, ${escapeHtml(buyer.name.split(" ")[0])}.</h1>
      <p>Your purchase of <strong>${escapeHtml(showcase.title)}</strong> from ${escapeHtml(showcase.ownerName)} has been authorized.</p>
      <table style="margin:16px 0;font-size:14px">
        <tr><td style="padding:4px 16px 4px 0;color:#666">Order</td><td>${order.reference}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#666">Amount</td><td>${formatPrice(showcase.price)}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#666">Paid with</td><td>${methodLabel}</td></tr>
      </table>
      <p>${escapeHtml(showcase.ownerName)} will be in touch to arrange delivery.</p>`),
  );

  void sendEmail(
    showcase.ownerEmail,
    `Item bought: ${showcase.title} — ${buyer.name}`,
    wrap(`
      <p style="font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#ff6b4a">Item bought</p>
      <h1 style="font-size:24px;margin:8px 0 16px">${escapeHtml(showcase.title)} just sold.</h1>
      <table style="margin:16px 0;font-size:14px">
        <tr><td style="padding:4px 16px 4px 0;color:#666">Buyer</td><td>${escapeHtml(buyer.name)} &lt;${escapeHtml(buyer.email)}&gt;</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#666">Order</td><td>${order.reference}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#666">Price</td><td>${formatPrice(showcase.price)}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#666">Metaverse fee (8%)</td><td>− ${formatPrice(fee)}</td></tr>
        <tr><td style="padding:4px 16px 4px 0;color:#666"><strong>You receive</strong></td><td><strong>${formatPrice(order.sellerReceives)}</strong></td></tr>
      </table>
      <p>Reply to this email or contact the buyer directly to arrange delivery.</p>`),
    buyer.email,
  );

  void sendNotification(
    `Purchase: ${showcase.title} — ${buyer.name} → ${showcase.ownerName}`,
    `<p>${escapeHtml(buyer.name)} (${escapeHtml(buyer.email)}) bought <strong>${escapeHtml(showcase.title)}</strong> for ${formatPrice(showcase.price)} via ${methodLabel}. Ref ${order.reference}.</p>`,
  );

  return NextResponse.json({ order }, { status: 201 });
}
