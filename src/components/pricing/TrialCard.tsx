"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Gift, Check, ArrowRight, SealCheck } from "@phosphor-icons/react/dist/ssr";
import GuidePointer from "@/components/ui/GuidePointer";
import { getSellerAccess, useSession, TRIAL_DAYS, MAX_SHOWCASES } from "@/lib/auth";
import { pricingTiers } from "@/lib/data";

const perks = [
  `Full builder access for ${TRIAL_DAYS} days`,
  `Publish up to ${MAX_SHOWCASES} AR showcases`,
  "AI story enhancement included",
  "Nothing charged today · cancel anytime",
];

export default function TrialCard() {
  const user = useSession();
  const router = useRouter();
  const access = user?.role === "seller" ? getSellerAccess(user) : null;
  const claimed = access !== null && access.state !== "unclaimed";
  const starter = pricingTiers[0];

  function handleClaim() {
    if (!user) return router.push("/signup");
    if (user.role !== "seller") return router.push("/explore");
    router.push("/billing?plan=trial");
  }

  return (
    <div className="relative mb-10 overflow-hidden rounded-3xl border border-[var(--accent)]/40 bg-[var(--surface)]">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[var(--accent)]/15 blur-3xl" />
      <div className="relative grid grid-cols-1 gap-8 p-8 md:grid-cols-[1.4fr_1fr] md:p-10">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--accent)]">
            <Gift size={12} weight="fill" /> Start here
          </span>
          <h2 className="mt-4 font-display text-3xl md:text-4xl">
            Free for {TRIAL_DAYS} days.<br />
            <span className="text-[var(--text-muted)]">Then storage from ${starter.monthlyPrice}/month.</span>
          </h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-[var(--text-muted)]">
            Claim your trial, add a card to authorize your account, and unlock the showcase
            builder. When the trial ends you roll onto the {starter.name} plan ({starter.storage}) —
            or pick a bigger plan below.
          </p>
          <ul className="mt-6 grid grid-cols-1 gap-2 text-sm text-[var(--text-muted)] sm:grid-cols-2">
            {perks.map((p) => (
              <li key={p} className="flex items-start gap-2">
                <Check size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col justify-center rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-6">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-5xl">$0</span>
            <span className="text-sm text-[var(--text-muted)]">today</span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            ${starter.monthlyPrice}/month after {TRIAL_DAYS} days · {starter.storage} storage
          </p>

          <div className="relative mt-6">
            {claimed ? (
              <Link href="/dashboard" className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--border)] px-5 py-3 text-sm font-medium transition-colors hover:text-[var(--text)]">
                <SealCheck size={16} weight="fill" className="text-[var(--accent)]" />
                Trial claimed · Go to dashboard
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleClaim}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[#14121A] shadow-[0_0_0_0_rgba(255,107,74,0.5)] transition-transform duration-100 hover:scale-[1.02] active:scale-95 motion-safe:animate-[pulseRing_2.4s_ease-out_infinite]"
                >
                  Claim your free trial
                  <ArrowRight size={16} weight="bold" />
                </button>
                {access?.state === "unclaimed" && <GuidePointer label="Click here to claim" />}
              </>
            )}
          </div>
          <p className="mt-4 text-center text-[11px] text-[var(--text-muted)]">
            Card required for authorization · No charge until day {TRIAL_DAYS + 1}
          </p>
        </div>
      </div>
    </div>
  );
}
