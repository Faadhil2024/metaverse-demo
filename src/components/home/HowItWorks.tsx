"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";

const steps = [
  {
    title: "Upload Your Piece",
    description: "Drop in a photo of your product — a sofa, a bag, a print — whatever you want to bring to life.",
    media: "/step-upload.png",
  },
  {
    title: "Tell Its Story",
    description: "Write it in your own words. Let AI polish it into copy that sells, then set your price.",
    media: "/step-module.png",
  },
  {
    title: "See It Come To Life",
    description: "Your product appears in AR, still or rotating in 3D, ready for customers to explore.",
    media: "/hero-video.mp4",
  },
];

export default function HowItWorks() {
  const containerRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Read the section's position every frame while it is on screen. This is
  // independent of how scrolling is dispatched (native, Lenis smooth scroll,
  // keyboard, anchors) so the three steps always advance as you scroll.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let frame = 0;
    let visible = false;

    function tick() {
      const rect = el!.getBoundingClientRect();
      const scrollable = el!.offsetHeight - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(1, Math.max(0, -rect.top / scrollable)) : 0;
      const index = Math.min(steps.length - 1, Math.floor(progress * steps.length));
      setActiveIndex((prev) => (prev === index ? prev : index));
      frame = visible ? requestAnimationFrame(tick) : 0;
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(tick);
    });
    observer.observe(el);
    tick();

    return () => {
      visible = false;
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const active = steps[activeIndex];

  return (
    <section
      ref={containerRef}
      className="relative bg-white text-black"
      style={{ height: `${steps.length * 100}vh` }}
    >
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-10 px-6 md:grid-cols-2 md:gap-16">
          {/* Left: stacked titles */}
          <div>
            <p className="mb-6 text-[10px] font-medium uppercase tracking-[0.22em] text-[var(--accent)]">
              How it works
            </p>
            {steps.slice(0, activeIndex + 1).map((step, i) => {
              const isActive = i === activeIndex;
              return (
                <div key={step.title} className="mb-2">
                  <motion.h3
                    initial={false}
                    animate={{
                      opacity: isActive ? 1 : 0.25,
                      color: isActive ? "var(--accent)" : "#000",
                    }}
                    transition={{ duration: 0.4 }}
                    className={`font-display leading-tight ${
                      isActive ? "text-4xl md:text-5xl" : "text-2xl md:text-3xl"
                    }`}
                  >
                    {step.title}
                  </motion.h3>

                  <AnimatePresence initial={false}>
                    {isActive && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                        className="overflow-hidden"
                      >
                        <p className="mt-3 max-w-sm text-black/60">{step.description}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
            <div className="mt-8 flex items-center gap-3 text-xs text-black/40">
              <span className="flex gap-1.5">
                {steps.map((s, i) => (
                  <span key={s.title} className={`h-1.5 rounded-full transition-all duration-300 ${i === activeIndex ? "w-6 bg-[var(--accent)]" : "w-1.5 bg-black/20"}`} />
                ))}
              </span>
              Step {activeIndex + 1} of {steps.length} · keep scrolling
            </div>
          </div>

          {/* Right: crossfading visual */}
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-black/10 bg-black/[0.03] shadow-xl">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeIndex}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="absolute inset-0"
              >
                {active.media.endsWith(".mp4") ? (
                  <video src={active.media} autoPlay loop muted playsInline className="h-full w-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={active.media} alt={active.title} className="h-full w-full object-cover" />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
