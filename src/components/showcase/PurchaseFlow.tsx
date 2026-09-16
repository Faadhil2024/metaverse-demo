"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, CheckCircle, EnvelopeSimple, Lock, SealCheck, ShieldCheck, Spinner, Cube } from "@phosphor-icons/react/dist/ssr";
import { CreditCardForm, type CardBrand, type CardState, type CardValidity } from "@/components/ui/credit-card-form";
import { PaymentMethodChooser, paymentMethods } from "@/components/ui/payment-methods";
import { useToast } from "@/components/ui/ToastProvider";
import { useSession } from "@/lib/auth";
import { formatPrice, type Showcase } from "@/lib/showcase-types";
import type { Order, PaymentMethod } from "@/lib/order-types";

export default function PurchaseFlow({ showcase }: { showcase: Showcase }) {
  const user = useSession();
  const router = useRouter();
  const { showToast } = useToast();
  const [method, setMethod] = useState<PaymentMethod>("visa");
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user === null) router.replace(`/login?next=/showcase/${showcase.id}/buy`);
  }, [user, router, showcase.id]);

  const isOwner = user?.email.toLowerCase() === showcase.ownerEmail.toLowerCase();
  const chosen = paymentMethods.find((m) => m.id === method)!;

  async function placeOrder(cardLast4: string | null) {
    if (!user) return;
    setSubmitting(true);
    try {
      await new Promise((r) => setTimeout(r, 1500)); // "authorizing" beat
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buyerEmail: user.email, showcaseId: showcase.id, method, cardLast4 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Purchase failed.");
      setOrder(data.order);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Purchase failed.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleCard(state: CardState, validity: CardValidity) {
    if (!validity.allValid) return showToast("error", "Please check your card details.");
    // Only the last 4 digits ever leave the browser.
    void placeOrder(state.number.slice(-4));
  }

  if (user === undefined) return <div className="mx-auto max-w-6xl px-6 py-20 text-[var(--text-muted)]">Loading...</div>;
  if (!user) return null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <Link href={`/showcase/${showcase.id}`} className="mb-8 flex w-fit items-center gap-2 text-sm text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--text)]">
        <ArrowLeft size={16} />
        Back to {showcase.title}
      </Link>

      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">Checkout</p>
          <h1 className="font-display text-4xl">Complete your purchase</h1>
        </div>
        <div className="flex items-center gap-4 text-xs text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5"><Lock size={13} /> Secure checkout</span>
          <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-[var(--accent)]" /> 256-bit TLS</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(280px,340px)_1fr]">
        {/* Product summary */}
        <aside className="flex flex-col gap-6">
          <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
            <div className="relative aspect-[4/3] bg-gradient-to-br from-[#3a3548] via-[#2a2634] to-[#14121a]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={showcase.image} alt={showcase.title} className="h-full w-full object-cover" />
              <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-2.5 py-1.5 text-[10px] font-medium text-white backdrop-blur-md">
                <Cube size={12} /> {showcase.category}
              </span>
            </div>
            <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl">{showcase.title}</h2>
                  {showcase.tagline && <p className="mt-1 text-xs text-[var(--accent)]">{showcase.tagline}</p>}
                  <p className="mt-2 text-xs text-[var(--text-muted)]">Sold by {showcase.ownerName}</p>
                </div>
                <span className="font-display text-2xl">{formatPrice(showcase.price)}</span>
              </div>
              <div className="mt-6 flex flex-col gap-2 border-t border-[var(--border)] pt-4 text-sm">
                <div className="flex justify-between text-[var(--text-muted)]"><span>Item</span><span>{formatPrice(showcase.price)}</span></div>
                <div className="flex justify-between text-[var(--text-muted)]"><span>Delivery</span><span>Arranged with seller</span></div>
                <div className="flex justify-between border-t border-[var(--border)] pt-2 font-medium"><span>Total today</span><span>{formatPrice(showcase.price)}</span></div>
              </div>
            </div>
          </div>

          {!isOwner && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-lg">Choose how to pay</h2>
                <span className="text-[10px] text-[var(--text-muted)]">Step 1 of 2</span>
              </div>
              <PaymentMethodChooser value={method} onChange={setMethod} />
            </div>
          )}
        </aside>

        {/* Payment */}
        <div className="flex flex-col gap-8">
          {isOwner ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-sm text-[var(--text-muted)]">
              This is your own showcase — you can&apos;t purchase it. Share the link with customers instead.
            </div>
          ) : (
            <>
              <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/50 p-6 md:p-8">
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="font-display text-xl">{method === "paypal" ? "Continue with PayPal" : "Card details"}</h2>
                  <span className="text-xs text-[var(--text-muted)]">Step 2 of 2</span>
                </div>

                {method === "paypal" ? (
                  <div className="flex flex-col items-start gap-4">
                    <p className="text-sm text-[var(--text-muted)]">You&apos;ll be asked to confirm {formatPrice(showcase.price)} with PayPal. 4 payments of {formatPrice(showcase.price / 4)}, interest-free.</p>
                    <button
                      type="button"
                      onClick={() => placeOrder(null)}
                      disabled={submitting}
                      className="flex items-center gap-2 rounded-full bg-[#ffc439] px-6 py-3 text-sm font-semibold text-[#003087] transition-transform active:scale-95 disabled:opacity-60"
                    >
                      {submitting && <Spinner size={16} className="animate-spin" />}
                      {submitting ? "Authorizing…" : `Pay ${formatPrice(showcase.price)} with PayPal`}
                    </button>
                  </div>
                ) : (
                  <CreditCardForm
                    key={method}
                    brand={method as CardBrand}
                    cardTitle={chosen.title}
                    ring1={chosen.ring[0]}
                    ring2={chosen.ring[1]}
                    defaultHolder={user.name}
                    cardOnRight
                    submitLabel={`Purchase · ${formatPrice(showcase.price)}`}
                    submitting={submitting}
                    onSubmit={handleCard}
                  />
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                  <span className="flex items-center gap-1.5"><SealCheck size={14} weight="fill" className="text-[var(--accent)]" /> Verified by ArcPay</span>
                  <span>Demo checkout · no real payment · test card 4242 4242 4242 4242</span>
                </div>
              </section>
            </>
          )}
        </div>
      </div>

      {/* AUTHORIZATION COMPLETE modal */}
      <AnimatePresence>
        {order && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 px-6 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-complete-title"
          >
            <motion.div
              initial={{ scale: 0.9, y: 16, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 22 }}
              className="w-full max-w-md rounded-3xl border border-[var(--accent)]/40 bg-[var(--surface)] p-8 text-center shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]"
            >
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.15, type: "spring", stiffness: 300, damping: 18 }}
                className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[var(--accent)]"
              >
                <CheckCircle size={44} weight="fill" />
              </motion.span>
              <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.28em] text-[var(--accent)]">Authorization complete</p>
              <h2 id="auth-complete-title" className="mt-3 font-display text-3xl">You&apos;re all set</h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
                <strong className="text-[var(--text)]">{showcase.title}</strong> · {formatPrice(order.price)} · Order {order.reference}
              </p>
              <p className="mt-4 flex items-center justify-center gap-2 text-sm text-[var(--text-muted)]">
                <EnvelopeSimple size={16} className="text-[var(--accent)]" />
                An email has been sent to {order.buyerEmail}
              </p>
              <div className="mt-8 flex flex-col gap-3">
                <Link href="/explore" className="rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[#14121A] transition-transform active:scale-95">
                  Continue exploring
                </Link>
                <Link href={`/showcase/${showcase.id}`} className="text-xs text-[var(--text-muted)] hover:text-[var(--text)]">
                  Back to the showcase
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
