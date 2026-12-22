import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export const metadata = { title: "Resources" };

const guides = [
  ["Explore an exhibition", "visit"],
  ["Scan a work with your phone", "scan"],
  ["Publish your first exhibition", "publish"],
  ["Print an artwork QR label", "print"],
];

export default function Resources() {
  return (
    <section className="grid min-h-[75svh] items-center gap-10 bg-[#F5F1E8] px-5 py-12 text-[#20201E] sm:px-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-16 lg:px-16 lg:py-20 2xl:px-20">
      <div>
        <h1 className="font-display text-5xl tracking-tight sm:text-6xl xl:text-7xl">Resources</h1>
        <nav aria-label="Practical guides" className="mt-9 divide-y divide-[#CFC4B6] border-y border-[#CFC4B6]">
          {guides.map(([title, id]) => (
            <Link key={id} href={`/resources/tutorials#${id}`} className="flex items-center justify-between gap-5 py-5 font-display text-2xl leading-tight hover:text-[#855135] focus-visible:outline-2 focus-visible:outline-offset-4 xl:text-3xl">
              {title}
              <ArrowUpRight aria-hidden="true" className="size-5 shrink-0" />
            </Link>
          ))}
        </nav>
        <div className="mt-6 flex flex-wrap gap-x-7 gap-y-2">
          <Link href="/resources/faq" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 focus-visible:outline-2">Frequently asked questions</Link>
          <Link href="/resources/blog" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 focus-visible:outline-2">Further reading</Link>
        </div>
      </div>
      <Image src="/step-upload.png" alt="Koi painting" width={823} height={805} sizes="(min-width: 1024px) 43vw, 100vw" className="block h-auto w-full" />
    </section>
  );
}
