import Link from "next/link";
import { Clock, Cube, HardDrives, SealCheck, CurrencyDollar } from "@phosphor-icons/react/dist/ssr";
import { MAX_SHOWCASES, TRIAL_DAYS, PLATFORM_FEE, type SellerAccess } from "@/lib/auth";
import { pricingTiers } from "@/lib/data";
import { formatPrice } from "@/lib/showcase-types";

function Stat({ icon: Icon, label, value, sub, bar }: { icon: typeof Clock; label: string; value: string; sub: string; bar?: number }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
        <Icon size={14} className="text-[var(--accent)]" />
        {label}
      </div>
      <div className="mt-3 font-display text-3xl">{value}</div>
      <div className="mt-1 text-xs text-[var(--text-muted)]">{sub}</div>
      {bar !== undefined && (
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--bg)]">
          <div className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-700" style={{ width: `${Math.min(100, Math.max(4, bar))}%` }} />
        </div>
      )}
    </div>
  );
}

export default function TrialStats({
  access,
  showcases,
  storageMb,
  sales,
  earnings,
}: {
  access: SellerAccess;
  showcases: number;
  storageMb: number;
  sales: number;
  earnings: number;
}) {
  const starter = pricingTiers[0];
  const planTier = access.state === "active" ? pricingTiers.find((t) => t.id === access.tier) ?? starter : starter;
  const storageGb = Number.parseInt(planTier.storage) || 10;
  const storagePct = (storageMb / 1024 / storageGb) * 100;

  return (
    <div className="mb-10">
      {access.state === "trialing" && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--accent)]/40 bg-gradient-to-r from-[var(--accent)]/15 to-transparent px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent)] text-[#14121A]">
              <SealCheck size={18} weight="fill" />
            </span>
            <div>
              <p className="text-sm font-medium">Trial account · {TRIAL_DAYS} days</p>
              <p className="text-xs text-[var(--text-muted)]">
                Full access until {access.endsAt.toLocaleDateString(undefined, { month: "short", day: "numeric" })}, then {starter.name} at ${starter.monthlyPrice}/month.
              </p>
            </div>
          </div>
          <Link href="/pricing" className="text-xs text-[var(--accent)] hover:underline">Change storage plan</Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {access.state === "trialing" ? (
          <Stat icon={Clock} label="Trial" value={`${access.daysLeft} day${access.daysLeft === 1 ? "" : "s"} left`} sub={`Day ${access.daysUsed + 1} of ${TRIAL_DAYS}`} bar={((access.daysUsed + 1) / TRIAL_DAYS) * 100} />
        ) : (
          <Stat icon={Clock} label="Plan" value={planTier.name} sub={`$${planTier.monthlyPrice}/month · renews monthly`} />
        )}
        <Stat icon={Cube} label="Showcases" value={`${showcases} / ${MAX_SHOWCASES}`} sub={showcases >= MAX_SHOWCASES ? "Limit reached — remove one to add more" : `${MAX_SHOWCASES - showcases} slot${MAX_SHOWCASES - showcases === 1 ? "" : "s"} available`} bar={(showcases / MAX_SHOWCASES) * 100} />
        <Stat icon={HardDrives} label="Storage" value={storageMb < 1 ? `${Math.round(storageMb * 1024)} KB` : `${storageMb.toFixed(1)} MB`} sub={`of ${planTier.storage} on ${planTier.name}`} bar={storagePct} />
        <Stat icon={CurrencyDollar} label="Earnings" value={formatPrice(earnings)} sub={sales === 0 ? "No sales yet" : `${sales} sale${sales === 1 ? "" : "s"} · after ${PLATFORM_FEE * 100}% fee`} />
      </div>
    </div>
  );
}
