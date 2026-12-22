import Link from "next/link";
import CategorizedFAQ from "@/components/resources/CategorizedFAQ";

export const metadata = { title: "Frequently asked questions" };

export default function FAQ() {
  return (
    <section className="min-h-[75svh] bg-[#F5F1E8] px-5 py-12 text-[#20201E] sm:px-8 lg:px-16 lg:py-20 2xl:px-20">
      <Link href="/resources" className="font-medium underline underline-offset-4 focus-visible:outline-2">Resources</Link>
      <h1 className="mb-12 mt-4 font-display text-4xl tracking-tight sm:text-6xl xl:text-7xl">Frequently asked questions</h1>
      <CategorizedFAQ />
      <Link href="/contact" className="mt-6 inline-flex min-h-11 items-center font-medium underline underline-offset-4 focus-visible:outline-2">Contact us</Link>
    </section>
  );
}
