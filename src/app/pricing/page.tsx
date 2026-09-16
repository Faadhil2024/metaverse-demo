import PricingSection from "@/components/pricing/PricingSection";
import TrialCard from "@/components/pricing/TrialCard";
import EnterpriseCard from "@/components/pricing/EnterpriseCard";
import CompareTable from "@/components/pricing/CompareTable";
import FAQAccordion from "@/components/pricing/FAQAccordion";
import { enterpriseTiers } from "@/lib/data";

export default function Pricing() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20">
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <p className="mb-3 text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">Storage subscription</p>
        <h1 className="font-display text-4xl md:text-5xl">Pay for storage, not features</h1>
        <p className="mt-4 text-sm leading-6 text-[var(--text-muted)]">
          Every plan unlocks the full showcase builder. You choose how much room your
          AR showcases need — and they stay live for as long as you&apos;re subscribed.
        </p>
      </div>

      <TrialCard />

      <div className="mb-8 text-center">
        <h2 className="font-display text-2xl">After your trial, pick your storage</h2>
        <p className="mt-2 text-sm text-[var(--text-muted)]">Upgrade or downgrade any time. Two months free on annual billing.</p>
      </div>
      <PricingSection />

      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
        {enterpriseTiers.map((tier) => (
          <EnterpriseCard key={tier.id} tier={tier} />
        ))}
      </div>

      <div className="mt-24">
        <h2 className="mb-8 text-center font-display text-3xl">Compare storage plans</h2>
        <CompareTable />
      </div>

      <div className="mt-24">
        <FAQAccordion />
      </div>
    </div>
  );
}
