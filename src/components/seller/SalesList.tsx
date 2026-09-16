import { EnvelopeSimple, ShoppingBag, Receipt } from "@phosphor-icons/react/dist/ssr";
import { formatPrice } from "@/lib/showcase-types";
import type { Order } from "@/lib/order-types";

const methodLabel = (o: Order) =>
  o.method === "paypal" ? "PayPal" : `${o.method === "visa" ? "Visa" : "Mastercard"} •••• ${o.cardLast4}`;

export default function SalesList({ orders }: { orders: Order[] | null }) {
  return (
    <section className="mb-12">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-display text-2xl">Items bought</h2>
        {orders && orders.length > 0 && (
          <span className="text-xs text-[var(--text-muted)]">{orders.length} sale{orders.length === 1 ? "" : "s"}</span>
        )}
      </div>

      {orders === null ? (
        <div className="rounded-2xl border border-[var(--border)] p-6 text-sm text-[var(--text-muted)]">Loading sales…</div>
      ) : orders.length === 0 ? (
        <div className="flex items-center gap-4 rounded-2xl border border-dashed border-[var(--border)] p-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface)] text-[var(--text-muted)]">
            <ShoppingBag size={18} />
          </span>
          <div>
            <p className="text-sm">No sales yet</p>
            <p className="text-xs text-[var(--text-muted)]">When a customer buys one of your showcases, their details appear here and you&apos;ll get an email.</p>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <ul className="divide-y divide-[var(--border)]">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={o.showcaseImage} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[var(--accent)]/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--accent)]">Bought</span>
                    <p className="truncate text-sm font-medium">{o.showcaseTitle}</p>
                  </div>
                  <p className="mt-1 text-sm">
                    {o.buyerName}
                    <a href={`mailto:${o.buyerEmail}`} className="ml-2 inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--accent)]">
                      <EnvelopeSimple size={12} /> {o.buyerEmail}
                    </a>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {new Date(o.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })} · {methodLabel(o)} · <span className="inline-flex items-center gap-1"><Receipt size={11} /> {o.reference}</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{formatPrice(o.price)}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">you receive {formatPrice(o.sellerReceives)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
