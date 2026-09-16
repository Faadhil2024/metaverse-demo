import Link from "next/link";
import { PlayCircle, ArrowRight } from "@phosphor-icons/react/dist/ssr";

export default function Tutorials() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-140px)] max-w-2xl flex-col items-center justify-center px-6 py-24 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
        <PlayCircle size={32} weight="fill" />
      </span>
      <p className="mt-6 text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">Tutorials</p>
      <h1 className="mt-3 font-display text-4xl">Tutorials will be added soon</h1>
      <p className="mt-4 max-w-md text-sm leading-6 text-[var(--text-muted)]">
        We&apos;re recording short walkthroughs on building your first AR showcase,
        telling your product&apos;s story, and setting the right price. Check back shortly.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/resources/faq" className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[#14121A] transition-transform duration-100 active:scale-95">
          Read the FAQ <ArrowRight size={14} weight="bold" />
        </Link>
        <Link href="/resources/blog" className="rounded-full border border-[var(--border)] px-5 py-2.5 text-sm transition-colors hover:text-[var(--text)]">
          Visit the blog
        </Link>
      </div>
    </div>
  );
}
