"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Spinner, ShieldCheck, SealCheck, CheckCircle, EnvelopeSimple } from "@phosphor-icons/react/dist/ssr";
import { CreditCardForm, type CardBrand, type CardState, type CardValidity } from "@/components/ui/credit-card-form";
import { PaymentMethodChooser, paymentMethods } from "@/components/ui/payment-methods";
import { useToast } from "@/components/ui/ToastProvider";
import { claimTrial, setTier, useSession, TRIAL_DAYS, type Tier } from "@/lib/auth";
import { pricingTiers } from "@/lib/data";
import type { PaymentMethod } from "@/lib/order-types";

function BillingForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { showToast } = useToast();

  const planParam = params.get("plan");
  const trial = planParam === "trial";
  const tier = pricingTiers.find((t) => t.id === planParam) ?? pricingTiers[0];
  const plan = tier.id as Tier;
  const price = params.get("price") ?? String(tier.monthlyPrice);
  const period = params.get("period") ?? "/month";
  const continuing = params.get("mode") === "continue";

  const user = useSession();
  const [method, setMethod] = useState<PaymentMethod>("visa");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (user === null) router.replace("/login");
    else if (user && user.role !== "seller") router.replace("/explore");
  }, [user, router]);

  const chosen = paymentMethods.find((m) => m.id === method)!;

  async function authorize() {
    setSubmitting(true);
    try {
      // Card details are validated in the browser only and never sent anywhere.
      await new Promise((r) => setTimeout(r, 1400));
      if (trial) {
        await claimTrial();
        setDone(true);
        showToast("success", "Card authorized. Your free trial is live.");
        setTimeout(() => router.replace("/dashboard"), 2600);
      } else {
        await setTier(plan);
        showToast("success", continuing ? "Card added. Your showcases stay live." : `You're on the ${tier.name} plan.`);
        router.replace("/dashboard");
      }
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Couldn't complete authorization.");
      setSubmitting(false);
    }
  }

  function handleCard(_state: CardState, validity: CardValidity) {
    if (!validity.allValid) return showToast("error", "Please check your card details.");
    void authorize();
  }

  if (done) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-md flex-col items-center justify-center px-6 py-20 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[var(--accent)]">
          <CheckCircle size={36} weight="fill" />
        </span>
        <p className="mt-6 text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">Authorization complete</p>
        <h1 className="mt-3 font-display text-3xl">Your {TRIAL_DAYS}-day trial is live</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
          Nothing was charged today. You&apos;ll roll onto the {pricingTiers[0].name} plan when the trial ends — cancel anytime before that.
        </p>
        <p className="mt-4 flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <EnvelopeSimple size={14} /> A confirmation email is on its way.
        </p>
        <p className="mt-8 flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <Spinner size={14} className="animate-spin" /> Taking you to your dashboard…
        </p>
      </div>
    );
  }

  if (user === undefined) return <div className="mx-auto max-w-6xl px-6 py-20 text-[var(--text-muted)]">Loading...</div>;
  if (!user) return null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">
            {trial ? "Claim your free trial" : continuing ? "Keep your showcases live" : `${tier.name} plan`}
          </p>
          <h1 className="mt-3 font-display text-4xl">{trial ? "Authorize your account" : "Confirm your plan"}</h1>
        </div>
        <div className="flex items-center gap-4 text-xs text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5"><Lock size={13} /> Secure checkout</span>
          <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-[var(--accent)]" /> 256-bit TLS</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(280px,340px)_1fr]">
        {/* Summary + method */}
        <aside className="flex flex-col gap-6">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            {trial ? (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-[var(--text-muted)]">Due today</span>
                  <span className="font-display text-4xl">$0.00</span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--text-muted)]">
                  <span>After {TRIAL_DAYS} days</span>
                  <span>${pricingTiers[0].monthlyPrice}/month · {pricingTiers[0].storage}</span>
                </div>
                <p className="mt-4 text-xs leading-5 text-[var(--text-muted)]">
                  Full builder access for {TRIAL_DAYS} days. Cancel anytime before the trial ends and you won&apos;t be charged.
                </p>
              </>
            ) : (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-[var(--text-muted)]">{tier.name}</span>
                  <span className="font-display text-3xl">${price}</span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--text-muted)]">
                  <span>Billed {period.replace("/", "per ")}</span>
                  <span>{tier.storage} storage</span>
                </div>
              </>
            )}
          </div>

          {continuing && (
            <p className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--surface)] px-4 py-3 text-xs leading-5 text-[var(--text-muted)]">
              Your free trial has ended. Add a card to keep your showcases live.{" "}
              <Link href="/pricing" className="text-[var(--accent)] hover:underline">Compare storage plans</Link>
            </p>
          )}

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg">Choose how to pay</h2>
              <span className="text-[10px] text-[var(--text-muted)]">Step 1 of 2</span>
            </div>
            <PaymentMethodChooser value={method} onChange={setMethod} />
          </div>
        </aside>

        {/* Card entry */}
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)]/50 p-6 md:p-8">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-display text-xl">{method === "paypal" ? "Continue with PayPal" : "Card details"}</h2>
            <span className="text-xs text-[var(--text-muted)]">Step 2 of 2</span>
          </div>

          {method === "paypal" ? (
            <div className="flex flex-col items-start gap-4">
              <p className="text-sm text-[var(--text-muted)]">
                You&apos;ll be asked to authorize your account with PayPal. {trial ? "Nothing is charged today." : `$${price} ${period}.`}
              </p>
              <button
                type="button"
                onClick={authorize}
                disabled={submitting}
                className="flex items-center gap-2 rounded-full bg-[#ffc439] px-6 py-3 text-sm font-semibold text-[#003087] transition-transform active:scale-95 disabled:opacity-60"
              >
                {submitting && <Spinner size={16} className="animate-spin" />}
                {submitting ? "Authorizing…" : "Authorize with PayPal"}
              </button>
            </div>
          ) : (
            <CreditCardForm
              key={method}
              brand={method as CardBrand}
              cardTitle={chosen.title}
              ring1={chosen.ring[0]}
              ring2={chosen.ring[1]}
              defaultHolder={user?.name ?? ""}
              cardOnRight
              submitLabel={trial ? "Authorize and start my trial" : continuing ? "Add card and continue" : "Confirm and subscribe"}
              submitting={submitting}
              onSubmit={handleCard}
            />
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <SealCheck size={14} weight="fill" className="text-[var(--accent)]" />
              Verified by ArcPay
            </span>
            <span>Cancel anytime</span>
          </div>
          <p className="mt-3 text-[11px] leading-5 text-[var(--text-muted)]">
            Demo checkout — no real payment is processed and card details never leave your browser. Test card: 4242 4242 4242 4242.
          </p>
        </section>
      </div>
    </div>
  );
}

export default function Billing() {
  return (
    <Suspense>
      <BillingForm />
    </Suspense>
  );
}
