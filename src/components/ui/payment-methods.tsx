import type { PaymentMethod } from "@/lib/order-types";

function VisaMark() {
  return (
    <span className="flex h-9 w-14 shrink-0 items-center justify-center rounded-md bg-white">
      <svg viewBox="0 0 120 40" className="h-5 w-12" aria-hidden="true">
        <text x="2" y="32" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="36" fill="#1a1f71">VISA</text>
      </svg>
    </span>
  );
}
function MastercardMark() {
  return (
    <span className="flex h-9 w-14 shrink-0 items-center justify-center rounded-md bg-white">
      <svg viewBox="0 0 60 36" className="h-6 w-10" aria-hidden="true">
        <circle cx="22" cy="18" r="14" fill="#eb001b" />
        <circle cx="38" cy="18" r="14" fill="#f79e1b" />
        <path d="M30 7.4a14 14 0 010 21.2 14 14 0 010-21.2z" fill="#ff5f00" />
      </svg>
    </span>
  );
}
function PaypalMark() {
  return (
    <span className="flex h-9 w-14 shrink-0 items-center justify-center rounded-md bg-white">
      <svg viewBox="0 0 60 40" className="h-6 w-10" aria-hidden="true">
        <text x="2" y="30" fontFamily="Arial, sans-serif" fontWeight="800" fontStyle="italic" fontSize="24" fill="#003087">Pay</text>
        <text x="34" y="30" fontFamily="Arial, sans-serif" fontWeight="800" fontStyle="italic" fontSize="24" fill="#009cde">Pal</text>
      </svg>
    </span>
  );
}

export type MethodOption = {
  id: PaymentMethod;
  title: string;
  sub: string;
  Mark: () => React.JSX.Element;
  ring: [string, string];
};

export const paymentMethods: MethodOption[] = [
  { id: "visa", title: "Visa", sub: "Pay with your Visa card", Mark: VisaMark, ring: ["#7288ff", "#38bdf8"] },
  { id: "mastercard", title: "Mastercard", sub: "Pay with your Mastercard", Mark: MastercardMark, ring: ["#ff6be7", "#f79e1b"] },
  { id: "paypal", title: "Pay with PayPal", sub: "Split into 4 interest-free payments", Mark: PaypalMark, ring: ["#009cde", "#003087"] },
];

export function PaymentMethodChooser({
  value,
  onChange,
  options = paymentMethods,
}: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  options?: MethodOption[];
}) {
  return (
    <div className="flex flex-col gap-3" role="radiogroup" aria-label="Payment method">
      {options.map((m) => {
        const selected = m.id === value;
        return (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(m.id)}
            className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition-colors ${
              selected ? "border-[var(--accent)] bg-[var(--bg)]" : "border-[var(--border)] hover:border-[var(--text-muted)]"
            }`}
          >
            <m.Mark />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{m.title}</span>
              <span className="block text-xs text-[var(--text-muted)]">{m.sub}</span>
            </span>
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-[var(--accent)]" : "border-[var(--text-muted)]"}`}>
              {selected && <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
