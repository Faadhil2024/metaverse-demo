"use client";

import {
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";

import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";

import {
  BackSide,
  MathUtils,
  SRGBColorSpace,
  TextureLoader,
} from "three";

import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";

import {
  isFilledSlot,
  type FilledPlaygroundSlot,
  type Playground,
} from "@/lib/playground-types";

import { playgroundScanId } from "@/lib/scan-types";

const WALL_RADIUS = 8;
const CAMERA_RADIUS = 2.7;
const ARTWORK_HEIGHT = 1.85;

function angleAt(index: number, total: number) {
  return Math.PI + ((total - 1) / 2 - index) * 0.5;
}

function Artwork({
  artwork,
  angle,
  onSelect,
}: {
  artwork: FilledPlaygroundSlot;
  angle: number;
  onSelect: () => void;
}) {
  const texture = useLoader(
    TextureLoader,
    artwork.image.dataUrl
  );

  useEffect(() => {
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
  }, [texture]);

  const ratio =
    artwork.image.width / artwork.image.height;

  const width = Math.min(2.4, 1.9 * ratio);
  const height = width / ratio;

  const radius = WALL_RADIUS - 0.06;

  return (
    <group
      position={[
        Math.sin(angle) * radius,
        ARTWORK_HEIGHT,
        Math.cos(angle) * radius,
      ]}
      rotation={[0, angle + Math.PI, 0]}
    >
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

function GalleryCamera({
  selected,
  total,
  reducedMotion,
}: {
  selected: number;
  total: number;
  reducedMotion: boolean;
}) {
  const currentAngle = useRef(
    angleAt(selected, total)
  );

  useFrame(({ camera }, delta) => {
    const targetAngle = angleAt(selected, total);

    currentAngle.current = reducedMotion
      ? targetAngle
      : MathUtils.damp(
          currentAngle.current,
          targetAngle,
          4,
          Math.min(delta, 0.1)
        );

    const angle = currentAngle.current;

    camera.position.set(
      Math.sin(angle) * CAMERA_RADIUS,
      1.7,
      Math.cos(angle) * CAMERA_RADIUS
    );

    camera.lookAt(
      Math.sin(angle) * WALL_RADIUS,
      ARTWORK_HEIGHT,
      Math.cos(angle) * WALL_RADIUS
    );
  });

  return null;
}

function GalleryScene({
  artworks,
  selected,
  onSelect,
  reducedMotion,
}: {
  artworks: FilledPlaygroundSlot[];
  selected: number;
  onSelect: (index: number) => void;
  reducedMotion: boolean;
}) {
  return (
    <>
      <color attach="background" args={["#35312C"]} />

      <ambientLight intensity={0.9} />

      <directionalLight
        position={[0, 6, 3]}
        intensity={1.2}
        color="#FFF3DA"
      />

      {/* Curved exhibition wall */}
      <mesh position={[0, 1.9, 0]}>
        <cylinderGeometry
          args={[
            WALL_RADIUS,
            WALL_RADIUS,
            3.8,
            96,
            1,
            true,
            Math.PI - 1.1,
            2.2,
          ]}
        />

        <meshStandardMaterial
          color="#EFE9DD"
          roughness={0.92}
          side={BackSide}
        />
      </mesh>

      {/* Gallery floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[WALL_RADIUS + 0.1, 96]} />

        <meshStandardMaterial
          color="#82776A"
          roughness={0.85}
        />
      </mesh>

      {artworks.map((artwork, index) => {
        const angle = angleAt(index, artworks.length);

        return (
          <group key={artwork.index}>

            {/* Individual artwork lighting */}
            <pointLight
              position={[
                Math.sin(angle) * 6,
                2.8,
                Math.cos(angle) * 6,
              ]}
              intensity={8}
              distance={6}
              decay={2}
              color="#FFF0D3"
            />

            <Artwork
              artwork={artwork}
              angle={angle}
              onSelect={() => onSelect(index)}
            />

          </group>
        );
      })}

      <GalleryCamera
        selected={selected}
        total={artworks.length}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

export default function VisitorGallery({
  exhibition,
  onFreeWalk,
}: {
  exhibition: Playground;
  onFreeWalk: () => void;
}) {
  const artworks = exhibition.slots.filter(isFilledSlot);

  const [selected, setSelected] = useState(0);

  const reducedMotion = useReducedMotion();
  const galleryRef = useRef<HTMLDivElement>(null);

  const dragStart = useRef<number | null>(null);
  const lastWheel = useRef(0);

  const artwork = artworks[selected];

  function navigate(direction: number) {
    setSelected((current) =>
      MathUtils.clamp(
        current + direction,
        0,
        Math.max(0, artworks.length - 1)
      )
    );
  }

  // Scroll through the exhibition.
  useEffect(() => {
    const element = galleryRef.current;

    if (!element) return;

    function onWheel(event: WheelEvent) {
      event.preventDefault();

      const now = Date.now();

      const movement =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;

      if (
        now - lastWheel.current < 400 ||
        Math.abs(movement) < 5
      ) {
        return;
      }

      lastWheel.current = now;

      setSelected((current) =>
        MathUtils.clamp(
          current + (movement > 0 ? 1 : -1),
          0,
          Math.max(0, artworks.length - 1)
        )
      );
    }

    element.addEventListener("wheel", onWheel, {
      passive: false,
    });

    return () => {
      element.removeEventListener("wheel", onWheel);
      document.body.style.cursor = "";
    };
  }, [artworks.length]);

  return (
    <section className="flex h-dvh flex-col overflow-hidden bg-[#20201E] text-[#F5F1E8]">

      {/* Exhibition navigation */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 bg-[#F5F1E8] px-5 py-4 text-[#20201E] sm:px-8">

        <div className="flex min-w-0 items-center gap-4">

          <Link
            href="/explore"
            aria-label="Back to Explore"
            className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <ArrowLeft size={22} />
          </Link>

          <div className="min-w-0">

            <h1 className="font-display truncate text-xl sm:text-2xl">
              {exhibition.name}
            </h1>

            <p className="mt-1 text-sm text-[#655D54]">
              {exhibition.ownerName}
            </p>

          </div>
        </div>

        <button
          type="button"
          onClick={onFreeWalk}
          className="whitespace-nowrap text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          Free walk
        </button>

      </header>

      {/* Interactive 3D gallery */}
      <div
        ref={galleryRef}
        role="region"
        aria-label="Interactive exhibition gallery"
        tabIndex={0}
        onKeyDown={(event) => {
          if (
            event.key === "ArrowLeft" ||
            event.key === "ArrowRight"
          ) {
            event.preventDefault();

            navigate(
              event.key === "ArrowRight" ? 1 : -1
            );
          }
        }}
        onPointerDown={(event) => {
          dragStart.current = event.clientX;
        }}
        onPointerUp={(event) => {
          if (dragStart.current === null) return;

          const distance =
            event.clientX - dragStart.current;

          if (Math.abs(distance) > 40) {
            navigate(distance < 0 ? 1 : -1);
          }

          dragStart.current = null;
        }}
        onPointerCancel={() => {
          dragStart.current = null;
        }}
        onPointerLeave={() => {
          dragStart.current = null;
        }}
        className="relative min-h-0 flex-1 touch-none cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
      >
        {artwork ? (
          <Canvas
            camera={{ fov: 53, near: 0.1, far: 40 }}
            dpr={[1, 1.5]}
            fallback={
              <p className="p-6">
                Your browser does not support the 3D gallery.
                Use the artwork links below.
              </p>
            }
          >
            <Suspense fallback={null}>
              <GalleryScene
                artworks={artworks}
                selected={selected}
                onSelect={setSelected}
                reducedMotion={Boolean(reducedMotion)}
              />
            </Suspense>
          </Canvas>
        ) : (
          <p className="p-6">
            No artworks have been added to this exhibition.
          </p>
        )}

        {artworks.length > 1 && (
          <p className="pointer-events-none absolute bottom-5 left-5 rounded-md bg-[#20201E]/80 px-4 py-2 text-sm text-[#F5F1E8] sm:left-8">
            <span className="hidden sm:inline">
              Scroll or drag to explore
            </span>

            <span className="sm:hidden">
              Swipe to explore
            </span>
          </p>
        )}
      </div>

      {/* Selected artwork information */}
      {artwork && (
        <footer className="shrink-0 bg-[#F5F1E8] px-5 py-5 text-[#20201E] sm:px-8">

          <div className="flex flex-wrap items-center justify-between gap-5">

            <div className="min-w-0">
              <p className="text-sm tabular-nums text-[#655D54]">
                {selected + 1} of {artworks.length} artworks
              </p>

              <h2 className="mt-2 break-words font-display text-2xl sm:text-3xl">
                {artwork.title}
              </h2>
            </div>

            {/* Direct artwork navigation */}
            <div className="flex items-center gap-3">

              <button
                type="button"
                aria-label="Previous artwork"
                disabled={selected === 0}
                onClick={() => navigate(-1)}
                className="flex h-11 w-11 items-center justify-center border border-[#A69C8F] hover:bg-[#E9E1D4] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-30"
              >
                <ArrowLeft size={20} />
              </button>

              <button
                type="button"
                aria-label="Next artwork"
                disabled={selected === artworks.length - 1}
                onClick={() => navigate(1)}
                className="flex h-11 w-11 items-center justify-center border border-[#A69C8F] hover:bg-[#E9E1D4] focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-30"
              >
                <ArrowRight size={20} />
              </button>

            </div>

            <div className="flex flex-wrap items-center gap-5">

              <Link
                href={`/playground/${exhibition.id}/product/${artwork.index}`}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-[#20201E] px-5 py-3 text-sm font-medium text-[#F5F1E8] focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                Explore artwork
                <ArrowUpRight size={16} />
              </Link>

              <Link
                href={`/scan/${encodeURIComponent(
                  playgroundScanId(exhibition.id, artwork.index)
                )}`}
                className="whitespace-nowrap text-sm font-medium text-[#855135] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                Experience in AR
              </Link>

            </div>

          </div>

        </footer>
      )}

    </section>
  );
}