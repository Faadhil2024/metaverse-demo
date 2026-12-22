"use client";

import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useSession } from "@/lib/auth";
import Nav from "@/components/Nav";

export default function Hero() {
  const user = useSession();
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const preference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const updatePlayback = () => {
      if (preference.matches) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    };

    updatePlayback();

    preference.addEventListener("change", updatePlayback);

    return () => {
      preference.removeEventListener("change", updatePlayback);
    };
  }, []);

  return (
    <section className="relative isolate overflow-hidden bg-[#101010] text-[#F5F1E8]">

      <video
        ref={videoRef}
        src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260622_204221_5339e40b-e73d-4ab0-9c65-79c18c66fd50.mp4"
        poster="/step-upload.png"
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-[70%_center]"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/25 sm:bg-transparent"
        style={{
          background:
            "linear-gradient(90deg, rgba(0,0,0,0.82) 0%, rgba(0,0,0,0.40) 48%, transparent 100%)",
        }}
      />

      <Nav transparent />

      <div className="relative z-10 flex min-h-svh w-full flex-col justify-center px-5 pb-12 pt-28 sm:px-8 lg:px-16 2xl:px-20">

        <h1 className="font-display max-w-3xl text-[clamp(2.5rem,11vw,3rem)] font-normal leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl 2xl:text-8xl">
          Art doesn&apos;t end
          <br className="hidden sm:block" />
          {" "}at the frame.
        </h1>

        <p className="mt-6 max-w-md text-base leading-relaxed text-[#DDD9D1] lg:text-lg">
          Scan a piece of art to discover its story,
          experience it in augmented reality and find
          pieces to bring home.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3 [&_a]:min-h-12 [&_a]:whitespace-nowrap">

          <Link
            href="/explore"
            className="inline-flex items-center gap-3 rounded-md bg-[#F5F1E8] px-6 py-3.5 text-sm font-medium text-[#20201E] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Explore exhibitions
            <ArrowRight size={18} />
          </Link>

          <Link
            href={user?.role === "seller" ? "/dashboard" : user === null ? "/signup" : "/#how-it-works"}
            className="inline-flex items-center rounded-md border border-white/40 px-6 py-3.5 text-sm font-medium transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            {user?.role === "seller" ? "Dashboard" : user === null ? "Create an exhibition" : "How it works"}
          </Link>

        </div>
      </div>
    </section>
  );
}