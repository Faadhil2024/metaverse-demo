import { Cube, ArrowsOutCardinal, ArrowsClockwise } from "@phosphor-icons/react/dist/ssr";
import type { DisplayMode } from "@/lib/showcase-types";

// A polished static "AR preview" frame: the product photo composited onto a
// simple room (wall + perspective floor) with a placement reticle. In "rotate"
// mode the photo spins on a 3D turntable (CSS perspective — a preview, not a
// reconstructed 3D model).
export default function ARViewer({
  image,
  title,
  displayMode = "still",
  compact = false,
}: {
  image: string | null;
  title: string;
  displayMode?: DisplayMode;
  compact?: boolean;
}) {
  const rotate = displayMode === "rotate";

  return (
    <div className={`relative isolate w-full overflow-hidden rounded-2xl border border-white/10 bg-[#1c1a22] ${compact ? "aspect-[4/3]" : "aspect-[16/10]"}`}>
      {/* Wall */}
      <div className="absolute inset-x-0 top-0 h-[58%] bg-gradient-to-b from-[#3a3548] via-[#2a2634] to-[#241f2d]" />
      {/* Floor */}
      <div className="absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-b from-[#1d1a24] to-[#100e14]" />
      <svg aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[42%] w-full text-white/[0.07]" viewBox="0 0 400 168" preserveAspectRatio="none" fill="none">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <line key={`v${i}`} x1={200 + (i - 4) * 30} y1="0" x2={200 + (i - 4) * 130} y2="168" stroke="currentColor" />
        ))}
        {[8, 22, 42, 70, 108, 160].map((y) => (
          <line key={`h${y}`} x1="0" y1={y} x2="400" y2={y} stroke="currentColor" />
        ))}
      </svg>
      {/* Horizon glow */}
      <div className="absolute inset-x-0 top-[58%] h-px bg-white/10" />
      <div className="absolute left-1/2 top-[58%] h-40 w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)]/10 blur-3xl" />

      {/* Product */}
      <div className="absolute inset-x-0 bottom-[14%] top-[10%] flex items-end justify-center px-[14%]" style={{ perspective: 900 }}>
        {image ? (
          <div className="relative flex h-full w-full items-end justify-center">
            {/* Turntable disc + shadow */}
            <div className={`absolute bottom-[-7%] left-1/2 h-[16%] w-[78%] -translate-x-1/2 rounded-[100%] bg-black/70 blur-xl ${rotate ? "motion-safe:animate-pulse" : ""}`} />
            {rotate && (
              <div className="absolute bottom-[-6%] left-1/2 h-[12%] w-[70%] -translate-x-1/2 rounded-[100%] border border-[var(--accent)]/40 bg-gradient-to-b from-white/[0.06] to-transparent" />
            )}
            <div
              className={`relative flex h-full w-full items-end justify-center ${rotate ? "motion-safe:[animation:turntable_9s_linear_infinite]" : ""}`}
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                alt={title}
                className="relative max-h-full max-w-full object-contain drop-shadow-[0_24px_40px_rgba(0,0,0,0.6)]"
                style={{ backfaceVisibility: "visible" }}
              />
              {rotate && (
                // Back face: mirrored copy so the object reads as solid while spinning.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={image}
                  alt=""
                  aria-hidden="true"
                  className="absolute bottom-0 max-h-full max-w-full object-contain opacity-90"
                  style={{ transform: "rotateY(180deg) translateZ(1px) scaleX(-1)" }}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/15 text-center text-white/50">
            <Cube size={32} />
            <span className="text-xs">Upload a photo to preview it in the room</span>
          </div>
        )}
      </div>

      {/* Reticle corners */}
      {["left-[10%] top-[8%] border-l border-t", "right-[10%] top-[8%] border-r border-t", "left-[10%] bottom-[12%] border-l border-b", "right-[10%] bottom-[12%] border-r border-b"].map((cls) => (
        <span key={cls} className={`absolute h-5 w-5 border-white/50 ${cls}`} />
      ))}

      {/* HUD */}
      <span className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-2.5 py-1.5 text-[10px] font-medium tracking-wide text-white backdrop-blur-md">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
        AR preview
      </span>
      {rotate && image && (
        <span className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-black/40 px-2.5 py-1.5 text-[10px] font-medium text-[var(--accent)] backdrop-blur-md">
          <ArrowsClockwise size={12} /> 3D · 360°
        </span>
      )}
      {!compact && (
        <span className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/40 px-2.5 py-1.5 text-[10px] text-white/80 backdrop-blur-md">
          <ArrowsOutCardinal size={12} />
          Drag to place · pinch to scale
        </span>
      )}
    </div>
  );
}
