import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";

import { getShowcase, recordView } from "@/lib/showcases";
import { formatPrice } from "@/lib/showcase-types";
import { showcaseScanId } from "@/lib/scan-types";
import ProductQR from "@/components/scan/ProductQR";

export const dynamic = "force-dynamic";

export default async function ShowcasePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const showcase = await getShowcase(id);

  if (!showcase) notFound();

  void recordView(id);

  return (
    <section className="min-h-[80svh] bg-[#F5F1E8] px-6 py-10 text-[#20201E] sm:px-8 lg:px-16 lg:py-16 2xl:px-20">

      <Link
        href="/explore"
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-[#655D54] transition-colors hover:text-[#20201E] focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Back to Explore
      </Link>

      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] xl:gap-16">

        {/* Original artwork */}
        <div className="min-w-0">

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={showcase.image}
            alt={showcase.title}
            className="block h-auto w-full"
          />

        </div>

        {/* Artwork information */}
        <div className="min-w-0 lg:pt-6">

          <p className="mb-4 text-sm font-medium text-[#655D54]">
            {showcase.category}
          </p>

          <h1 className="font-display break-words text-4xl font-normal leading-tight tracking-tight sm:text-5xl xl:text-6xl">
            {showcase.title}
          </h1>

          <p className="mt-4 text-base font-medium text-[#655D54]">
            By {showcase.ownerName}
          </p>

          {showcase.tagline && (
            <p className="mt-6 font-display text-xl italic leading-relaxed text-[#655D54]">
              {showcase.tagline}
            </p>
          )}

          {/* Artwork story */}
          <div className="mt-8">

            <h2 className="text-lg font-medium">
              About this piece
            </h2>

            <div className="mt-3 space-y-4 break-words text-base leading-relaxed text-[#655D54] lg:text-lg">
              {showcase.story
                .split(/\n{2,}/)
                .filter(Boolean)
                .map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
            </div>

          </div>

          {/* Purchase options */}
          <div className="mt-8">

            <p className="font-display text-3xl tabular-nums">
              {formatPrice(showcase.price)}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-4">

              <Link
                href={`/showcase/${showcase.id}/buy`}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-[#20201E] px-6 py-3 text-sm font-medium transition-colors hover:bg-[#20201E] hover:text-[#F5F1E8] focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                Buy artwork
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>

              <Link
                href="/contact"
                className="text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                Enquire about this piece
              </Link>

            </div>

          </div>

          <ProductQR
            scanId={showcaseScanId(showcase.id)}
            title={showcase.title}
            appearance="editorial"
          />

        </div>

      </div>

    </section>
  );
}