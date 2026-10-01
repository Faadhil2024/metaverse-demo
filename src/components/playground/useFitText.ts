"use client";

import { useLayoutEffect, useRef } from "react";

export function useFitText(text: string) {
  const ref = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    let frame = 0;
    let active = true;
    const fit = () => {
      if (!active) return;
      element.textContent = text;
      element.style.fontSize = "16px";
      for (let size = 16; size > 12 && element.scrollHeight > element.clientHeight + 1; size--) {
        element.style.fontSize = `${size - 1}px`;
      }
      if (element.scrollHeight <= element.clientHeight + 1) return;
      const sentences = text.match(/[^.!?]+[.!?]+(?:["'”’])?(?:\s+|$)/g) ?? [];
      let candidate = "";
      for (const sentence of sentences) {
        element.textContent = `${candidate}${sentence.trim()}…`;
        if (element.scrollHeight > element.clientHeight + 1) break;
        candidate += `${sentence.trim()} `;
      }
      if (candidate) {
        element.textContent = `${candidate.trim()}…`;
        return;
      }
      const words = text.split(/\s+/);
      while (words.length) {
        element.textContent = `${words.join(" ")}…`;
        if (element.scrollHeight <= element.clientHeight + 1) return;
        words.pop();
      }
      element.textContent = "…";
    };
    const schedule = () => { if (active) { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit); } };
    fit();
    const observer = new ResizeObserver(schedule);
    if (element.parentElement) observer.observe(element.parentElement);
    window.addEventListener("resize", schedule);
    document.fonts.ready.then(schedule);
    return () => { active = false; cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("resize", schedule); };
  }, [text]);
  return ref;
}
