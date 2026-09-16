import Link from "next/link";
import { Tag, CreditCard, Cube, ArrowRight } from "@phosphor-icons/react/dist/ssr";
import GuidePointer from "@/components/ui/GuidePointer";
import { TRIAL_DAYS, MAX_SHOWCASES } from "@/lib/auth";

const steps = [
  { icon: Tag, title: "Open Pricing", text: "Find the free-trial card at the top of the page." },
  { icon: CreditCard, title: "Claim your free trial", text: `Add a card to authorize your account. $0 today, ${TRIAL_DAYS} days of full access.` },
  { icon: Cube, title: "Build your first showcase", text: `Upload a photo, tell its story, set a price. Up to ${MAX_SHOWCASES} showcases.` },
];

// Shown on the dashboard to entrepreneurs who haven't claimed their trial yet.
export default function ClaimGuide({ firstName }: { firstName: string }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-[var(--accent)]/15 blur-3xl" />
      <div className="relative grid grid-cols-1 gap-10 p-8 md:grid-cols-[1.1fr_1fr] md:p-12">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">Welcome, {firstName}</p>
          <h2 className="mt-3 font-display text-3xl md:text-4xl">Three steps to your first AR showcase</h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-[var(--text-muted)]">
            Your dashboard unlocks the moment you claim your free trial. It takes about a minute
            and nothing is charged today.
          </p>
          <ol className="mt-8 flex flex-col gap-5">
            {steps.map((s, i) => {
              const Icon = s.icon;
              return (
                <li key={s.title} className="flex gap-4">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${i === 0 ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]" : "border-[var(--border)] text-[var(--text-muted)]"}`}>
                    <Icon size={16} />
                  </span>
                  <div>
                    <p className={`text-sm font-medium ${i === 0 ? "" : "text-[var(--text-muted)]"}`}>
                      <span className="mr-2 text-xs text-[var(--text-muted)]">0{i + 1}</span>{s.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">{s.text}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg)] p-8 text-center">
          <span className="text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--text-muted)]">Start here</span>
          <p className="mt-3 font-display text-2xl">Claim {TRIAL_DAYS} days free</p>
          <p className="mt-2 text-xs text-[var(--text-muted)]">Full builder access · cancel anytime</p>
          <div className="relative mt-6 w-full">
            <Link
              href="/pricing"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3 text-sm font-medium text-[#14121A] transition-transform duration-100 hover:scale-[1.02] active:scale-95 motion-safe:animate-[pulseRing_2.4s_ease-out_infinite]"
            >
              Go to Pricing
              <ArrowRight size={16} weight="bold" />
            </Link>
            <GuidePointer label="Click here first" />
          </div>
        </div>
      </div>
    </div>
  );
}
