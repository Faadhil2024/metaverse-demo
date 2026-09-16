import { useId } from "react";
import {
  ArrowUpRight,
  Heart,
  Eye,
  Cube,
  Wind,
  CubeTransparent,
  Globe,
  PaintBrush,
  Waveform,
  Quotes,
  FrameCorners,
  ClockCounterClockwise,
  MagnifyingGlass,
} from "@phosphor-icons/react/dist/ssr";

import type { Module } from "@/lib/data";

const iconMap: Record<
  string,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  Motion: Wind,
  "3D": CubeTransparent,
  Metaverse: Globe,
  Style: PaintBrush,
  Abstract: Waveform,
  Narrative: Quotes,
  Exhibition: FrameCorners,
  Restoration: ClockCounterClockwise,
  Detail: MagnifyingGlass,
};

type Cover = {
  scene: "ribbon" | "gallery" | "landscape" | "print" | "wave" | "narrative" | "vase";
  palette: [string, string, string, string, string];
  caption: string;
};

const covers: Record<string, Cover> = {
  animate: { scene: "ribbon", palette: ["#d6d2e3", "#9693b1", "#fff5e9", "#b8a3ee", "#54477d"], caption: "The art of movement" },
  dimensionalize: { scene: "gallery", palette: ["#c5baa7", "#8e8372", "#faf0d8", "#c28d54", "#413a30"], caption: "A new dimension" },
  worldbuild: { scene: "landscape", palette: ["#a4c8b5", "#386d5c", "#f2efd3", "#b9d4a0", "#285548"], caption: "Beyond the canvas" },
  restyle: { scene: "print", palette: ["#e2c8aa", "#b99576", "#fff3d5", "#d7653f", "#263e45"], caption: "Another point of view" },
  frequencies: { scene: "wave", palette: ["#20282f", "#10161e", "#f3d4a0", "#f79160", "#506f9a"], caption: "Finding a visual rhythm" },
  "distant-voices": { scene: "narrative", palette: ["#b7c8c8", "#718d91", "#eef2d9", "#d9f487", "#284448"], caption: "Every piece has a story" },
  biennale: { scene: "gallery", palette: ["#bd4e3d", "#772d2b", "#f7c29b", "#e7b9a1", "#542c30"], caption: "Space for expression" },
  endhauts: { scene: "ribbon", palette: ["#efc6b1", "#c89386", "#fff1d5", "#e59073", "#a04d60"], caption: "An endless unfolding" },
  foundation: { scene: "vase", palette: ["#c6b9a0", "#93836d", "#f8efdc", "#b8ab89", "#675a42"], caption: "Preserve what matters" },
  "gallery-walk": { scene: "gallery", palette: ["#cbd0d3", "#8b959b", "#f5f3ed", "#6897a6", "#344954"], caption: "Step inside the collection" },
  porzellan: { scene: "vase", palette: ["#b7c5d2", "#768d9f", "#fffef6", "#b8cedd", "#28527a"], caption: "Beauty in the details" },
  "high-island": { scene: "landscape", palette: ["#c9cebc", "#698d7c", "#eeeacb", "#a5b191", "#3a625c"], caption: "Art on a different scale" },
};

function ModuleArtwork({ cover, moduleId }: { cover: Cover; moduleId: string }) {
  const id = useId();
  const [background, floor, light, color, dark] = cover.palette;
  const fill = (name: string) => `url(#${id}-${name})`;

  return (
    <svg viewBox="0 0 480 360" fill="none" aria-hidden="true" focusable="false" className="h-full w-full">
      <defs>
        <linearGradient id={`${id}-backdrop`} x2="0.8" y2="1">
          <stop stopColor={background} />
          <stop offset="1" stopColor={floor} />
        </linearGradient>
        <linearGradient id={`${id}-material`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop stopColor={light} />
          <stop offset="0.32" stopColor={color} />
          <stop offset="0.6" stopColor={light} />
          <stop offset="0.82" stopColor={color} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`${id}-wall`} x2="1" y2="0.3">
          <stop stopColor={light} />
          <stop offset="1" stopColor={background} />
        </linearGradient>
        <radialGradient id={`${id}-orb`} cx="0.3" cy="0.2" r="0.8">
          <stop stopColor={light} />
          <stop offset="0.5" stopColor={color} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
        <radialGradient id={`${id}-shadow`}>
          <stop stopColor={dark} stopOpacity="0.5" />
          <stop offset="1" stopColor={dark} stopOpacity="0" />
        </radialGradient>
        <pattern id={`${id}-grid`} width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0V40" stroke={light} strokeOpacity="0.12" />
        </pattern>
      </defs>
      <path fill={fill("backdrop")} d="M0 0h480v360H0z" />
      {cover.scene === "ribbon" && (
        <g>
          <path d="M0 270 480 235V360H0Z" fill={light} fillOpacity="0.12" />
          <ellipse cx="244" cy="285" rx="164" ry="32" fill={fill("shadow")} />
          <g transform={moduleId === "endhauts" ? "translate(478 12) scale(-1 1)" : "rotate(-12 240 180)"}>
            {Array.from({ length: 7 }, (_, i) => (
              <ellipse key={i} cx={190 + i * 17} cy={143 + i * 9} rx="67" ry="101" transform={`rotate(-32 ${190 + i * 17} ${143 + i * 9})`} stroke={dark} strokeOpacity="0.18" strokeWidth="19" />
            ))}
            {Array.from({ length: 7 }, (_, i) => (
              <ellipse key={i} cx={185 + i * 17} cy={138 + i * 9} rx="67" ry="101" transform={`rotate(-32 ${185 + i * 17} ${138 + i * 9})`} stroke={fill("material")} strokeWidth="16" />
            ))}
          </g>
          <path d="M34 276h38m-19-19v38M409 95h38m-19-19v38" stroke={light} strokeOpacity="0.6" />
        </g>
      )}
      {cover.scene === "gallery" && (
        <g>
          <path d="M0 0h480v258H0z" fill={fill("wall")} />
          <path d="M0 0 95 48v179L0 297Zm480 0-83 48v179l83 70Z" fill={background} />
          <path d="m0 297 95-70h302l83 70v63H0Z" fill={floor} />
          <path d="M95 227 0 297m397-70 83 70M240 227v133M149 227 90 360m241-133 59 133" stroke={light} strokeOpacity="0.22" />
          <path d="M164 228V119a76 76 0 0 1 152 0v109Z" fill={dark} />
          <path d="M177 228V124a63 63 0 0 1 126 0v104Z" fill={fill("backdrop")} />
          <path d="M177 228V124a63 63 0 0 1 63-63v167Z" fill={dark} fillOpacity="0.16" />
          <ellipse cx="254" cy="275" rx="100" ry="22" fill={fill("shadow")} />
          <path d="m206 225 41-12 43 12-42 14Z" fill={light} />
          <path d="M206 225v46l42 15v-47Z" fill={background} />
          <path d="m248 239 42-14v46l-42 15Z" fill={floor} />
          {moduleId === "gallery-walk" ? (
            <g>
              <path d="M219 214v-54h50v54Z" fill={fill("material")} />
              <circle cx="244" cy="150" r="25" fill={fill("orb")} />
              <path d="m37 94 35 10v88l-35 13Z" fill={dark} />
              <path d="m42 101 25 7v79l-25 9Z" fill={color} />
              <path d="m413 104 39-11v114l-39-14Z" fill={dark} />
              <path d="m419 108 26-8v95l-26-9Z" fill={light} />
            </g>
          ) : (
            <g transform="rotate(-22 246 169)">
              <ellipse cx="246" cy="169" rx="35" ry="53" stroke={dark} strokeWidth="20" />
              <ellipse cx="241" cy="166" rx="35" ry="53" stroke={fill("material")} strokeWidth="18" />
            </g>
          )}
          <path d="M109 80h32v115h-32z" fill={background} />
          <path d="M114 85h22v105h-22z" fill={color} />
          <path d="M337 80h43v65h-43z" fill={dark} />
          <path d="M342 85h33v55h-33z" fill={color} />
          <circle cx="358" cy="109" r="12" fill={light} fillOpacity="0.65" />
        </g>
      )}
      {cover.scene === "landscape" && (
        <g>
          <circle cx="358" cy="93" r="41" fill={light} fillOpacity="0.65" />
          <path d="m0 246 91-69 63 45 83-102 98 104 76-57 69 44v149H0Z" fill={dark} fillOpacity="0.12" />
          <path d="M0 260c95-58 143 32 227-2s157-60 253-5v107H0Z" fill={dark} fillOpacity="0.16" />
          <ellipse cx="240" cy="300" rx="174" ry="32" fill={fill("shadow")} />
          <path d="m70 234 178-65 163 59-174 76Z" fill={light} />
          <path d="m70 234 167 57v29L70 261Z" fill={color} />
          <path d="m237 291 174-63v30l-174 62Z" fill={dark} />
          <path d="m105 230 144-51 126 47-138 53Z" fill={color} />
          {moduleId === "high-island" ? (
            <g>
              {[0, 1, 2, 3, 4].map((step) => (
                <g key={step} transform={`translate(${step * 23} ${-step * 17})`}>
                  <path d="m133 236 33-13 40 15-33 14Z" fill={light} />
                  <path d="m133 236 40 16v25l-40-15Z" fill={color} />
                  <path d="m173 252 33-14v25l-33 14Z" fill={dark} />
                </g>
              ))}
              <circle cx="323" cy="192" r="24" fill={fill("orb")} />
            </g>
          ) : (
            <g>
              <path d="M176 231V133a62 62 0 0 1 124 0v98l-25 9V135a37 37 0 0 0-74 0v105Z" fill={dark} />
              <path d="M164 225V127a62 62 0 0 1 124 0v98l-25 9V129a37 37 0 0 0-74 0v105Z" fill={fill("wall")} />
              <path d="m288 225 12 6-25 9-12-6Z" fill={floor} />
              <circle cx="328" cy="223" r="29" fill={fill("orb")} />
              <circle cx="138" cy="210" r="17" fill={fill("orb")} />
            </g>
          )}
          <path d="m329 284 37-14m-23 28 37-14" stroke={light} strokeOpacity="0.65" />
        </g>
      )}
      {cover.scene === "print" && (
        <g>
          <ellipse cx="249" cy="290" rx="179" ry="30" fill={fill("shadow")} />
          <g transform="rotate(-12 185 175)">
            <path d="M91 65h176v224H91z" fill={dark} fillOpacity="0.2" transform="translate(7 8)" />
            <path d="M91 65h176v224H91z" fill={light} />
            <path d="M108 82h142v164H108z" fill={dark} />
            <path d="M108 202c73 1 15-96 87-104s-15 108 55 105v43H108Z" fill={color} />
            <circle cx="150" cy="123" r="23" fill={background} />
            <path d="M108 263h51m-51 7h84" stroke={dark} strokeWidth="2" />
          </g>
          <g transform="rotate(10 313 188)">
            <path d="M232 82h150v214H232z" fill={dark} fillOpacity="0.2" transform="translate(6 6)" />
            <path d="M232 82h150v214H232z" fill={light} />
            <path d="M246 96h122v152H246z" fill={color} />
            <path d="M253 243V167a53 53 0 0 1 106 0v76" fill={dark} />
            <path d="M268 243v-72a38 38 0 0 1 76 0v72" fill={background} />
            <path d="M283 243v-68a23 23 0 0 1 46 0v68" fill={color} />
            <path d="M246 269h72m-72 7h43" stroke={dark} strokeWidth="2" />
          </g>
        </g>
      )}
      {cover.scene === "wave" && (
        <g>
          <path d="M0 0h480v360H0z" fill={fill("grid")} />
          {Array.from({ length: 38 }, (_, i) => (
            <path key={i} d={`M-20 ${110 + i * 3.4} C85 ${285 + i * 1.4}, 114 ${-38 + i * 4.8}, 234 ${120 + i * 3.4} S365 ${304 - i * 5.3}, 500 ${111 + i * 4.2}`} stroke={i < 18 ? light : color} strokeOpacity={0.35 + i / 65} strokeWidth="1.6" />
          ))}
          <circle cx="240" cy="180" r="106" stroke={light} strokeOpacity="0.15" />
          <path d="M34 280v12h42m369-212V68h-42" stroke={light} strokeOpacity="0.5" />
        </g>
      )}
      {cover.scene === "narrative" && (
        <g>
          <path d="M0 0h480v360H0z" fill={fill("grid")} />
          <g transform="rotate(-8 240 180)">
            <path d="M116 69h250v213H116z" fill={dark} fillOpacity="0.15" transform="translate(9 12)" />
            <path d="M116 69h250v213H116z" fill={light} />
            <path d="M137 90h34m155 0h19" stroke={dark} strokeOpacity="0.6" />
            <text x="137" y="149" fontFamily="Georgia, serif" fontSize="48" fill={dark}>Distant</text>
            <text x="137" y="196" fontFamily="Georgia, serif" fontSize="48" fontStyle="italic" fill={dark}>voices.</text>
            <path d="M138 227h163m-163 8h146m-146 8h89" stroke={dark} strokeOpacity="0.35" strokeWidth="2" />
          </g>
          <rect x="223" y="239" width="192" height="51" rx="25.5" fill={dark} />
          <circle cx="249" cy="264" r="14" fill={color} />
          <path d="m246 258 9 6-9 6Z" fill={dark} />
          {Array.from({ length: 25 }, (_, i) => {
            const height = 5 + (Math.sin(i * 1.7) + 1) * 10;
            return <path key={i} d={`M${276 + i * 4.6} ${264 - height / 2}v${height}`} stroke={light} strokeWidth="2" strokeLinecap="round" />;
          })}
        </g>
      )}
      {cover.scene === "vase" && (
        <g>
          <path d="M0 260h480v100H0z" fill={background} />
          <circle cx="241" cy="170" r="127" stroke={light} strokeOpacity="0.3" />
          <circle cx="241" cy="170" r="142" stroke={light} strokeOpacity="0.15" />
          <ellipse cx="250" cy="295" rx="114" ry="23" fill={fill("shadow")} />
          <path d="m152 274 91-22 88 22-88 22Z" fill={light} />
          <path d="M152 274v22l91 25v-25Z" fill={background} />
          <path d="m243 296 88-22v22l-88 25Z" fill={floor} />
          <path d="M213 84c12 25 9 50-10 71-58 64-47 123 37 123s95-59 37-123c-19-21-22-46-10-71Z" fill={fill("material")} />
          <ellipse cx="240" cy="84" rx="27" ry="8" fill={light} />
          <ellipse cx="240" cy="84" rx="21" ry="4" fill={dark} fillOpacity="0.7" />
          <path d="M217 115q23 9 46 0M208 144q32 13 64 0M193 246q47 19 94 0" stroke={dark} strokeOpacity="0.55" strokeWidth="3" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${191 + i * 23} 225q-14-17 0-33t0-28m0 42q18-15 13-25m-13 38q-17-10-14-20`} stroke={dark} strokeOpacity="0.55" strokeWidth="1.8" />
          ))}
          {moduleId === "foundation" && (
            <g>
              <path d="M240 87v190c-84 0-95-59-37-122 19-21 22-45 10-68Z" fill={floor} fillOpacity="0.4" />
              <path d="m208 159 16 25-17 26 22 30m-42-45 20 15-9 22" stroke={dark} strokeOpacity="0.5" />
              <path d="M240 60v237" stroke={light} strokeOpacity="0.8" strokeDasharray="4 5" />
              <circle cx="240" cy="180" r="10" fill={light} />
              <path d="m237 176-3 4 3 4m6-8 3 4-3 4" stroke={dark} strokeWidth="1.5" />
            </g>
          )}
        </g>
      )}
    </svg>
  );
}

export function CardArtwork({ artwork }: { artwork: string }) {
  return <ModuleArtwork cover={covers[artwork] ?? covers.animate} moduleId={artwork} />;
}

export default function ModuleCard({ module }: { module: Module }) {
  const Icon = iconMap[module.category] ?? Cube;
  const cover = covers[module.id] ?? covers.animate;

  return (
    <a
      href={module.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1c1a22] transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-white/25 hover:shadow-[0_16px_48px_-16px_#00000099] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] motion-reduce:transform-none motion-reduce:transition-none"
    >
      <div className="relative isolate aspect-[4/3] overflow-hidden bg-stone-800">
        <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.045] motion-reduce:transform-none motion-reduce:transition-none">
          <ModuleArtwork cover={cover} moduleId={module.id} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />

        {/* Category "skin" watermark */}
        <div className="absolute left-4 top-4 flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-2.5 py-1.5 text-[10px] font-medium tracking-wide text-white backdrop-blur-md">
          <Icon size={13} />
          {module.category}
        </div>
        <div className="absolute inset-x-4 bottom-4 text-white">
          <span className="text-[10px] font-medium uppercase tracking-[0.18em]">{cover.caption}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        {/* Author */}
        <div className="mb-3 flex items-center gap-2">
          <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-[9px] font-medium text-white/80">
            {module.author.charAt(0)}
          </div>
          <span className="truncate text-[11px] text-[#b4afbd]">{module.author}</span>
        </div>

        {/* Module information */}
        <h3 className="text-xl font-medium tracking-tight text-[#f2efea]">{module.name}</h3>
        <p className="mt-2 mb-5 min-h-10 text-[13px] leading-5 text-[#b4afbd]">{module.description}</p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-white/10 pt-4">
          <div className="flex items-center gap-3 text-[11px] text-[#b4afbd]">
            <span className="flex items-center gap-1" aria-label={`${module.likes} likes`}>
              <Heart size={13} aria-hidden="true" />
              {module.likes}
            </span>
            <span className="flex items-center gap-1" aria-label={`${module.views} views`}>
              <Eye size={13} aria-hidden="true" />
              {module.views}
            </span>
          </div>
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-[#f2efea] transition-colors group-hover:text-[var(--accent)] group-focus-visible:text-[var(--accent)]">
            Open experience
            <ArrowUpRight size={14} aria-hidden="true" />
          </span>
        </div>
        <span className="sr-only">Opens on an external platform in a new tab.</span>
      </div>
    </a>
  );
}
