import Link from "next/link";
import { QrCode } from "@phosphor-icons/react/dist/ssr";

export default function ScanLink({ scanId, title, className = "" }: { scanId: string; title?: string; className?: string }) {
  return (
    <Link href={`/scan/${encodeURIComponent(scanId)}`} aria-label={title ? `Scan ${title} in AR` : "Scan in AR"} className={`inline-flex items-center justify-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-2 text-xs font-medium transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] ${className}`}>
      <QrCode size={16} aria-hidden="true" /> Scan AR
    </Link>
  );
}
