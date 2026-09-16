"use client";

import { motion } from "motion/react";
import { CursorClick } from "@phosphor-icons/react/dist/ssr";

// An animated "mouse" that glides onto its parent and clicks, with a hint label.
// Render inside a `relative` wrapper around the element you want the user to click.
export default function GuidePointer({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div className={`pointer-events-none absolute -bottom-3 left-1/2 z-20 ${className}`} aria-hidden="true">
      <motion.div
        initial={{ x: 90, y: 70, opacity: 0 }}
        animate={{ x: [90, 6, 6, 6, 90], y: [70, 4, 4, 4, 70], opacity: [0, 1, 1, 1, 0] }}
        transition={{ duration: 3.6, times: [0, 0.35, 0.5, 0.8, 1], repeat: Infinity, repeatDelay: 0.6, ease: "easeInOut" }}
        className="relative"
      >
        <motion.span
          animate={{ scale: [1, 1, 0.85, 1, 1] }}
          transition={{ duration: 3.6, times: [0, 0.45, 0.5, 0.58, 1], repeat: Infinity, repeatDelay: 0.6 }}
          className="block text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
        >
          <CursorClick size={30} weight="fill" />
        </motion.span>
        <motion.span
          animate={{ scale: [0, 0, 2.2], opacity: [0, 0.6, 0] }}
          transition={{ duration: 3.6, times: [0, 0.48, 0.75], repeat: Infinity, repeatDelay: 0.6 }}
          className="absolute left-1 top-1 h-6 w-6 rounded-full border-2 border-[var(--accent)]"
        />
        <span className="absolute left-8 top-6 whitespace-nowrap rounded-full bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-[#14121A] shadow-lg">
          {label}
        </span>
      </motion.div>
    </div>
  );
}
