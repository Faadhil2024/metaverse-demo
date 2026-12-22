"use client";

import { useSession } from "@/lib/auth";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";

export default function CreatorInvitation() {
  const user = useSession();
  return (
    <section className="bg-[#25221F] px-6 py-16 text-[#F5F1E8] sm:px-8 sm:py-20 lg:px-16 lg:py-24 2xl:px-20">

      <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">

        <h2 className="font-display max-w-3xl text-4xl font-normal leading-[1.08] tracking-tight sm:text-5xl xl:text-7xl">
          Let people experience your work.
        </h2>

        <div>
          <p className="max-w-lg text-base leading-relaxed text-[#D4C5B7] lg:text-lg">
            Turn your collection into an interactive exhibition.
            Share its story, connect it to augmented reality
            and reach visitors beyond your physical space.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">

            <Link
              href={user?.role === "seller" ? "/dashboard" : user === null ? "/signup" : "/pricing"}
              className="inline-flex items-center gap-3 rounded-md bg-[#F5F1E8] px-6 py-3.5 text-sm font-medium text-[#20201E] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              {user?.role === "seller" ? "Open dashboard" : user === null ? "Create an exhibition" : "Creator plans"}
              <ArrowRight size={18} />
            </Link>

            <Link
              href="/contact"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#D4C5B7] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              For galleries
              <ArrowUpRight size={16} />
            </Link>

          </div>
        </div>

      </div>
    </section>
  );
}