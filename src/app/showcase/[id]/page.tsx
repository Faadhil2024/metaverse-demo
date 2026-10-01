import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, Heart, Cube, ShoppingBag } from "@phosphor-icons/react/dist/ssr";
import ARViewer from "@/components/showcase/ARViewer";
import { getShowcase, recordView } from "@/lib/showcases";
import { formatPrice } from "@/lib/showcase-types";
import { showcaseScanId } from "@/lib/scan-types";
import ProductQR from "@/components/scan/ProductQR";

export const dynamic = "force-dynamic";

export default async function ShowcasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const showcase = await getShowcase(id);
  if (!showcase) notFound();
  void recordView(id);

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <Link href="/explore" className="mb-8 flex w-fit items-center gap-2 text-sm text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--text)]">
        <ArrowLeft size={16} />
        Back to Explore
      </Link>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.3fr_1fr]">
        <ARViewer image={showcase.image} title={showcase.title} displayMode={showcase.displayMode} />

        <div>
          <span className="flex w-fit items-center gap-1.5 rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] font-medium tracking-wide text-[var(--text-muted)]">
            <Cube size={12} /> {showcase.category}
          </span>
          <h1 className="mt-4 font-display text-4xl">{showcase.title}</h1>
          {showcase.tagline && <p className="mt-2 text-sm text-[var(--accent)]">{showcase.tagline}</p>}
          <p className="mt-3 font-display text-2xl">{formatPrice(showcase.price)}</p>

          <div className="mt-4 flex items-center gap-2 text-sm text-[var(--text-muted)]">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[10px] font-medium text-white/80">
              {showcase.ownerName.charAt(0)}
            </span>
            {showcase.ownerName}
            <span className="mx-1">·</span>
            <span className="flex items-center gap-1"><Heart size={13} />{showcase.likes}</span>
            <span className="flex items-center gap-1"><Eye size={13} />{showcase.views + 1}</span>
          </div>

          <div className="mt-8 flex flex-col gap-4 text-[15px] leading-7 text-[var(--text-muted)]">
            {showcase.story.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/showcase/${showcase.id}/buy`} className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium text-[#14121A] transition-transform duration-100 hover:scale-[1.02] active:scale-95">
              <ShoppingBag size={16} weight="fill" />
              Buy · {formatPrice(showcase.price)}
            </Link>
            <Link href="/contact" className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] px-5 py-3 text-sm transition-colors duration-150 hover:border-[var(--text-muted)] hover:text-[var(--text)]">
              Enquire about this piece
            </Link>
          </div>
          <ProductQR scanId={showcaseScanId(showcase.id)} title={showcase.title} />
        </div>
      </div>
    </div>
  );
}
