"use client";

import { useEffect, useRef } from "react";

const steps = [
  {
    title: "Discover",
    description:
      "Find a piece that catches your attention, whether in a physical gallery or an online exhibition.",
  },
  {
    title: "Scan",
    description:
      "Open the artwork's QR code on your phone and point your camera at the piece.",
  },
  {
    title: "Experience",
    description:
      "See the artwork in motion, explore its story and discover it through augmented reality.",
  },
];

export default function HowItWorks() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const preference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let visible = false;

    function updatePlayback() {
      if (visible && !preference.matches) {
        video?.play().catch(() => {});
      } else {
        video?.pause();
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        updatePlayback();
      },
      { threshold: 0.35 }
    );

    observer.observe(video);

    preference.addEventListener("change", updatePlayback);

    return () => {
      observer.disconnect();
      preference.removeEventListener(
        "change",
        updatePlayback
      );
      video.pause();
    };
  }, []);

  return (
    <section
      id="how-it-works"
      className="bg-[#F5F1E8] px-6 py-16 text-[#20201E] sm:px-8 sm:py-20 lg:px-16 lg:py-24 2xl:px-20"
    >
      <div className="grid w-full items-center gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)] xl:gap-16">

        <div>
          <h2 className="font-display text-4xl font-normal leading-[1.08] tracking-tight sm:text-5xl xl:text-6xl">
            From canvas to
            <br className="hidden xl:block" />
            {" "}augmented reality
          </h2>

          <ol className="mt-10 space-y-8">

            {steps.map((step, index) => (
              <li
                key={step.title}
                className="grid grid-cols-[32px_1fr] gap-4"
              >
                <span className="pt-1 font-mono text-sm font-medium text-[#86786B]">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div>
                  <h3 className="text-xl font-medium">
                    {step.title}
                  </h3>

                  <p className="mt-2 max-w-md text-sm leading-relaxed text-[#655D54] sm:text-base">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}

          </ol>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-4">

          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/step-upload.png"
              alt="Original painting of a koi fish"
              width={823}
              height={805}
              loading="lazy"
              className="block aspect-square w-full object-cover"
            />

            <figcaption className="mt-3 text-sm text-[#655D54]">
              Original artwork
            </figcaption>
          </figure>

          <figure>
            <video
              ref={videoRef}
              src="/hero-video.mp4"
              poster="/step-upload.png"
              muted
              loop
              playsInline
              preload="metadata"
              aria-label="Animated interpretation of the koi artwork"
              className="block aspect-square w-full object-cover"
            />

            <figcaption className="mt-3 text-sm text-[#655D54]">
              Animated interpretation
            </figcaption>
          </figure>

        </div>
      </div>
    </section>
  );
}