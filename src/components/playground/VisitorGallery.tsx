"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Canvas,
  useFrame,
  useLoader,
} from "@react-three/fiber";

import { useReducedMotion } from "motion/react";

import {
  BackSide,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  MathUtils,
  Object3D,
  SRGBColorSpace,
  TextureLoader,
} from "three";

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  X,
} from "lucide-react";

import Link from "next/link";

import {
  isFilledSlot,
  type FilledPlaygroundSlot,
  type Playground,
} from "@/lib/playground-types";

import { playgroundScanId } from "@/lib/scan-types";

const WALL_RADIUS = 8;
const ART_RADIUS = 7.85;
const ART_HEIGHT = 1.85;
const SPACING = 0.35;
const FOV = 50;

function canvasSize(ratio: number) {
  const width = Math.min(2.3, 2.15 * ratio);
  return { width, height: width / ratio };
}

// A repeating oak parquet tile, generated once rather than loaded over the network.
function oakTile() {
  const size = 512;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const row = Math.floor(y / 32);
    for (let x = 0; x < size; x++) {
      const offset = (x + row * 97) % size;
      const board = row * 2 + Math.floor(offset / 256);
      const grain = y + 1.3 * Math.sin(offset * 0.027 + board);
      const tone = 9 * Math.sin(board * 13.9) + 4 * Math.sin(grain * 2)
        + 3 * Math.sin(grain * 5.7 + offset * 0.06);
      const seam = y % 32 === 0 || offset % 256 === 0 ? 0.72 : 1;
      const i = (y * size + x) * 4;
      pixels[i] = (172 + tone) * seam;
      pixels[i + 1] = (137 + tone) * seam;
      pixels[i + 2] = (102 + tone) * seam;
      pixels[i + 3] = 255;
    }
  }
  const map = new DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(5, 5);
  map.colorSpace = SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

function GalleryFloor() {
  const [oak] = useState(oakTile);
  useEffect(() => () => oak.dispose(), [oak]);

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[WALL_RADIUS + 0.05, 192]} />
        <meshStandardMaterial map={oak} roughness={0.52} />
      </mesh>
      <mesh position={[0, 0.045, 0]}>
        <cylinderGeometry args={[7.975, 7.975, 0.09, 192, 1, true]} />
        <meshStandardMaterial side={BackSide} color="#675848" />
      </mesh>
    </>
  );
}

function angleAt(index: number, total: number) {
  return Math.PI + ((total - 1) / 2 - index) * SPACING;
}

// Individual artwork and its exhibition lighting
function Artwork({
  artwork,
  angle,
  onSelect,
}: {
  artwork: FilledPlaygroundSlot;
  angle: number;
  onSelect: () => void;
}) {
  const source = useLoader(
    TextureLoader,
    artwork.image.dataUrl
  );

  const [target] = useState(() => new Object3D());

  // Keep the loader's shared texture untouched.
  const texture = useMemo(() => {
    const copy = source.clone();
    copy.colorSpace = SRGBColorSpace;
    copy.needsUpdate = true;
    return copy;
  }, [source]);
  useEffect(() => () => texture.dispose(), [texture]);

  const ratio =
    artwork.image.width / artwork.image.height;

  const { width, height } = canvasSize(ratio);

  return (
    <group
      position={[
        Math.sin(angle) * ART_RADIUS,
        ART_HEIGHT,
        Math.cos(angle) * ART_RADIUS,
      ]}
      rotation={[0, angle + Math.PI, 0]}
    >

      {/* Gallery spotlight */}
      <primitive
        object={target}
        position={[0, 0, -0.15]}
      />

      <spotLight
        position={[0, 2.1, 1.85]}
        target={target}
        intensity={19}
        angle={0.61}
        penumbra={0.9}
        distance={8}
        decay={2}
        color="#FFF1D8"
      />

      {/* Soft contact shadow without a shadow map per spotlight. */}
      <mesh position={[0, -0.055, -0.075]}>
        <planeGeometry args={[width + 0.28, height + 0.28]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader={`
            varying vec2 vUv;
            void main() {
              vUv = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            varying vec2 vUv;
            void main() {
              vec2 edge = min(vUv, 1.0 - vUv);
              float alpha = smoothstep(0.0, 0.085, min(edge.x, edge.y));
              gl_FragColor = vec4(0.16, 0.105, 0.065, alpha * 0.34);
            }
          `}
        />
      </mesh>

      {/* Canvas depth */}
      <mesh position={[0, 0, -0.035]}>
        <boxGeometry args={[width, height, 0.065]} />

        <meshStandardMaterial
          color="#C8BDA9"
          roughness={0.9}
        />
      </mesh>

      {/* Original artwork */}
      <mesh
        onClick={(event) => {
          event.stopPropagation();

          if (event.delta < 6) {
            onSelect();
          }
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <planeGeometry args={[width, height]} />

        <meshBasicMaterial
          map={texture}
          toneMapped={false}
        />
      </mesh>

    </group>
  );
}

// Camera moves along the curved exhibition wall
function GalleryCamera({
  position,
  total,
  zoomed,
  reducedMotion,
  ratio,
}: {
  position: number;
  total: number;
  zoomed: boolean;
  reducedMotion: boolean;
  ratio: number;
}) {
  const current = useRef(angleAt(position, total));
  const radius = useRef(2.6);
  const firstFrame = useRef(true);
  const cameraHeight = useRef(1.62);
  const lookHeight = useRef(1.68);

  useFrame(({ camera, size }, delta) => {
    const aspect =
      size.width / Math.max(size.height, 1);

    const targetAngle = angleAt(position, total);
    const { width, height } = canvasSize(ratio);
    const viewHeight = 2 * Math.tan(MathUtils.degToRad(FOV) / 2);
    const fit = Math.max(height, width / Math.max(aspect, 0.1)) / viewHeight;

    // Allow the camera to move behind the room centre on narrow phones.
    const closeDistance = fit / (aspect < 0.85 ? 0.86 : 0.72);
    const overview = Math.max(5.25, closeDistance * 1.3);
    const distance = zoomed ? closeDistance : overview;
    const targetRadius = MathUtils.clamp(ART_RADIUS - distance, -6.8, 6.7);

    const targetHeight = zoomed
      ? ART_HEIGHT
      : 1.62;

    const targetLookHeight = zoomed
      ? ART_HEIGHT
      : 1.72;

    const time = Math.min(delta, 0.08);

    const smooth = (
      value: number,
      target: number,
      speed: number
    ) =>
      reducedMotion || firstFrame.current
        ? target
        : MathUtils.damp(value, target, speed, time);

    current.current = smooth(
      current.current,
      targetAngle,
      8
    );

    radius.current = smooth(
      radius.current,
      targetRadius,
      4.5
    );

    cameraHeight.current = smooth(
      cameraHeight.current,
      targetHeight,
      4.5
    );

    lookHeight.current = smooth(
      lookHeight.current,
      targetLookHeight,
      4.5
    );

    firstFrame.current = false;
    const angle = current.current;

    camera.position.set(
      Math.sin(angle) * radius.current,
      cameraHeight.current,
      Math.cos(angle) * radius.current
    );

    camera.lookAt(
      Math.sin(angle) * ART_RADIUS,
      lookHeight.current,
      Math.cos(angle) * ART_RADIUS
    );
  });

  return null;
}

function GalleryScene({
  artworks,
  position,
  selected,
  zoomed,
  reducedMotion,
  onSelect,
}: {
  artworks: FilledPlaygroundSlot[];
  position: number;
  selected: number;
  zoomed: boolean;
  reducedMotion: boolean;
  onSelect: (index: number) => void;
}) {
  const active = artworks[selected];

  return (
    <>
      <color attach="background" args={["#181817"]} />

      <ambientLight intensity={0.7} />

      <hemisphereLight
        args={["#FFF9ED", "#4A443B", 0.65]}
      />

      {/* Continuous circular exhibition wall */}
      <mesh position={[0, 2.05, 0]}>
        <cylinderGeometry
          args={[
            WALL_RADIUS,
            WALL_RADIUS,
            4.1,
            192,
            1,
            true,
          ]}
        />

        <meshStandardMaterial
          color="#E8E3D9"
          roughness={0.96}
          side={BackSide}
        />
      </mesh>

      <GalleryFloor />

      <mesh position={[0, 4.03, 0]}>
        <cylinderGeometry args={[7.98, 7.98, 0.045, 192, 1, true]} />
        <meshBasicMaterial color="#FFF1D6" side={BackSide} />
      </mesh>

      {/* Ceiling */}
      <mesh
        position={[0, 4.1, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[8.1, 192]} />

        <meshStandardMaterial
          color="#83796D"
          roughness={1}
        />
      </mesh>

      {/* Artwork installations */}
      {artworks.map((artwork, index) => (
        <Artwork
          key={artwork.index}
          artwork={artwork}
          angle={angleAt(index, artworks.length)}
          onSelect={() => onSelect(index)}
        />
      ))}

      <GalleryCamera
        position={position}
        total={artworks.length}
        zoomed={zoomed}
        reducedMotion={reducedMotion}
        ratio={
          active
            ? active.image.width / active.image.height
            : 1
        }
      />
    </>
  );
}

export default function VisitorGallery({
  exhibition,
}: {
  exhibition: Playground;
}) {
  const artworks = exhibition.slots.filter(isFilledSlot);

  const [position, setPosition] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [interacted, setInteracted] = useState(false);

  const reducedMotion = useReducedMotion();

  const galleryRef = useRef<HTMLDivElement>(null);

  const drag = useRef<{
    x: number;
    position: number;
  } | null>(null);

  const maxIndex = Math.max(0, artworks.length - 1);

  const selected = MathUtils.clamp(
    Math.round(position),
    0,
    maxIndex
  );

  const artwork = artworks[selected];

  const settle = useRef<number | undefined>(undefined);

  function finishDrag() {
    if (!drag.current) return;
    drag.current = null;
    setPosition(Math.round);
  }

  function navigate(direction: number) {
    setZoomed(false);
    setInteracted(true);

    setPosition((current) =>
      MathUtils.clamp(
        Math.round(current) + direction,
        0,
        maxIndex
      )
    );
  }

  function focusArtwork(index: number) {
    setInteracted(true);
    setPosition(index);

    setZoomed((current) =>
      selected === index ? !current : true
    );
  }

  // Continuous wheel and trackpad movement
  useEffect(() => {
    const element = galleryRef.current;

    if (!element) return;

    function onWheel(event: WheelEvent) {
      if (event.ctrlKey) return;

      event.preventDefault();

      const movement =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;

      if (!movement || drag.current) return;
      window.clearTimeout(settle.current);
      settle.current = window.setTimeout(() => setPosition(Math.round), 180);

      const multiplier =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? 400
            : 1;

      setInteracted(true);
      setZoomed(false);

      setPosition((current) =>
        MathUtils.clamp(
          current + movement * multiplier * 0.0025,
          0,
          maxIndex
        )
      );
    }

    element.addEventListener("wheel", onWheel, {
      passive: false,
    });

    return () => {
      window.clearTimeout(settle.current);
      element.removeEventListener("wheel", onWheel);
      document.body.style.cursor = "";
    };
  }, [maxIndex]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setZoomed(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <section className="relative isolate h-dvh w-full overflow-hidden bg-[#181817] text-[#F5F1E8]">

      {/* Full-screen exhibition */}
      <div
        ref={galleryRef}
        role="region"
        aria-label="Interactive exhibition gallery"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            navigate(-1);
          }

          if (event.key === "ArrowRight") {
            event.preventDefault();
            navigate(1);
          }
        }}
        onPointerDown={(event) => {
          if (!event.isPrimary) return;

          window.clearTimeout(settle.current);
          drag.current = {
            x: event.clientX,
            position,
          };
        }}
        onPointerMove={(event) => {
          if (!drag.current || !event.isPrimary) return;

          const distance =
            drag.current.x - event.clientX;

          if (Math.abs(distance) < 6) return;

          setZoomed(false);
          setInteracted(true);

          const sensitivity = Math.max(
            180,
            event.currentTarget.clientWidth * 0.32
          );

          setPosition(
            MathUtils.clamp(
              drag.current.position + distance / sensitivity,
              0,
              maxIndex
            )
          );
        }}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerLeave={finishDrag}
        className="absolute inset-0 touch-none cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-[-3px]"
      >
        {artwork ? (
          <Canvas
            camera={{
              fov: FOV,
              near: 0.1,
              far: 40,
            }}
            dpr={[1, 1.5]}
            gl={{ antialias: true }}
            fallback={
              <p className="px-6 pt-32">
                The 3D gallery is unavailable in this browser.
                Use the artwork links below.
              </p>
            }
          >
            <Suspense fallback={null}>
              <GalleryScene
                artworks={artworks}
                position={position}
                selected={selected}
                zoomed={zoomed}
                reducedMotion={Boolean(reducedMotion)}
                onSelect={focusArtwork}
              />
            </Suspense>
          </Canvas>
        ) : (
          <p className="px-6 pt-32">
            This exhibition has no artworks yet.
          </p>
        )}
      </div>

      {/* Floating navigation */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 bg-gradient-to-b from-black/65 via-black/25 to-transparent px-5 pb-12 pt-5 sm:px-8 sm:pt-7">

        <div className="flex min-w-0 items-center gap-4">

          <Link
            href="/explore"
            aria-label="Back to Explore"
            className="pointer-events-auto flex h-11 w-11 shrink-0 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <ArrowLeft size={23} />
          </Link>

          <div className="min-w-0">

            <h1 className="font-display truncate text-xl sm:text-2xl">
              {exhibition.name}
            </h1>

            <p className="mt-1 truncate text-sm text-white/80">
              {exhibition.ownerName}
            </p>

          </div>
        </div>

      </header>

      {/* Close artwork inspection */}
      {zoomed && (
        <button
          type="button"
          aria-label="Exit artwork close-up"
          onClick={() => setZoomed(false)}
          className="absolute right-5 top-24 z-30 flex h-11 w-11 items-center justify-center rounded-full bg-[#20201E]/85 text-white focus-visible:outline-2 focus-visible:outline-offset-4 sm:right-8"
        >
          <X size={22} />
        </button>
      )}

      {/* Artwork information */}
      {artwork && (
        <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-5 pb-6 pt-14 sm:px-10 sm:pb-9">

          <div className="flex flex-wrap items-end justify-between gap-5">

            <div className="min-w-0 flex-1">

              <p className="mb-2 pr-28 text-sm tabular-nums sm:pr-0 text-white/75">
                {selected + 1} of {artworks.length}
              </p>

              <h2
                aria-live="polite"
                className="font-display pr-28 sm:pr-0 line-clamp-2 break-words text-2xl font-normal tracking-tight sm:text-3xl lg:text-4xl"
              >
                {artwork.title}
              </h2>

              <div className="pointer-events-auto mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">

                <Link
                  href={`/playground/${exhibition.id}/product/${artwork.index}`}
                  className="inline-flex items-center gap-2 whitespace-nowrap text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  Explore artwork
                  <ArrowUpRight size={16} />
                </Link>

                <Link
                  href={`/scan/${encodeURIComponent(
                    playgroundScanId(
                      exhibition.id,
                      artwork.index
                    )
                  )}`}
                  className="whitespace-nowrap text-sm font-medium text-[#EAD1B4] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
                >
                  Experience in AR
                </Link>

              </div>

            </div>

            {/* Navigation controls */}
            {artworks.length > 1 && (
              <div className="absolute right-5 top-12 flex flex-col items-start gap-4 sm:static sm:items-end">

                <div className="pointer-events-auto flex gap-3">

                  <button
                    type="button"
                    aria-label="Previous artwork"
                    disabled={selected === 0}
                    onClick={() => navigate(-1)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/50 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-30"
                  >
                    <ArrowLeft size={19} />
                  </button>

                  <button
                    type="button"
                    aria-label="Next artwork"
                    disabled={selected === maxIndex}
                    onClick={() => navigate(1)}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/50 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-30"
                  >
                    <ArrowRight size={19} />
                  </button>

                </div>

                {!interacted && (
                  <p className="hidden text-sm text-white/75 lg:block">
                    Scroll or drag to move. Select an artwork to look closer.
                  </p>
                )}

              </div>
            )}

          </div>
        </footer>
      )}

    </section>
  );
}
