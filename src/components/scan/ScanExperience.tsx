"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import { ArrowLeft, Camera } from "@phosphor-icons/react/dist/ssr";
import { useToast } from "@/components/ui/ToastProvider";
import type { ScanProduct } from "@/lib/scan-types";
import { compileScanTarget, targetBlobUrl } from "@/lib/scan-compiler-client";
import { startCameraScan } from "@/lib/scan-camera-client";
import ProductQR from "./ProductQR";
import ScanProductCard, { scanPrice } from "./ScanProductCard";
import SellerPanel from "./SellerPanel";

type ScanState = "landing" | "preparing" | "scanning" | "recognized" | "error";
type Session = { controller: AbortController; stop?: () => void; blobUrl?: string };
const buttonClass = "inline-flex min-h-12 items-center gap-3 whitespace-nowrap rounded-md bg-[#20201E] px-6 py-3 text-base font-medium text-[#F5F1E8] hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#20201E]";

function useScanProduct(scanId: string) {
  const [product, setProduct] = useState<ScanProduct | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { showToast } = useToast();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setError("");
      setProduct(null);
      try {
        const response = await fetch(`/api/scan/${encodeURIComponent(scanId)}`, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "This product is unavailable or no longer published.");
        if (!data.product?.image?.dataUrl || !data.product?.seller?.name || !data.product?.normalHref) throw new Error("The product details are incomplete. Please try again.");
        if (!controller.signal.aborted) setProduct(data.product);
      } catch (failure) {
        if (controller.signal.aborted) return;
        const message = failure instanceof Error ? failure.message : "Couldn't load this product. Please try again.";
        setError(message);
        showToast("error", message);
      }
    }
    void load();
    return () => controller.abort();
  }, [scanId, attempt, showToast]);
  return { product, error, retry: () => setAttempt((value) => value + 1) };
}

export default function ScanExperience({
  scanId,
  autoStart = false,
}: {
  scanId: string;
  autoStart?: boolean;
}) {
  const { product, error: loadError, retry } = useScanProduct(scanId);
  const { showToast } = useToast();
  const [state, setState] = useState<ScanState>("landing");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [reading, setReading] = useState(false);
  const [sellerOpen, setSellerOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const session = useRef<Session | null>(null);
  const autoStarted = useRef(false);

  const dispose = useCallback(() => {
    const current = session.current;
    session.current = null;
    if (!current) return;
    current.controller.abort();
    current.stop?.();
    if (current.blobUrl) URL.revokeObjectURL(current.blobUrl);
  }, []);

  useEffect(() => {
    const pause = () => {
      if (!session.current) return;
      dispose();
      setSellerOpen(false);
      setState("landing");
    };
    const visibility = () => { if (document.visibilityState === "hidden") pause(); };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", pause);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pause);
      dispose();
    };
  }, [dispose, scanId]);

  const start = useCallback(async () => {
    if (!product || !container.current || session.current) return;
    setError("");
    setReading(false);
    setProgress(null);
    setSellerOpen(false);
    const current: Session = { controller: new AbortController() };
    session.current = current;
    const signal = current.controller.signal;
    const active = () => !signal.aborted && session.current === current;
    const fail = (message: string) => {
      if (!active()) return;
      dispose();
      setSellerOpen(false);
      setError(message);
      setState("error");
      showToast("error", message);
    };
    setState("preparing");
    try {
      const local = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
      if (!window.isSecureContext && !local) throw new Error("Camera access needs HTTPS. Open this page using a secure HTTPS address, then try again.");
      let targetUrl = product.targetUrl;
      if (!targetUrl) {
        const target = await compileScanTarget(product.image, (value) => { if (active()) setProgress(Math.max(0, Math.min(100, Math.round(value)))); }, signal);
        if (!active()) return;
        const url = await targetBlobUrl(target);
        if (!active()) { URL.revokeObjectURL(url); return; }
        current.blobUrl = url;
        targetUrl = url;
      }
      if (!active()) return;
      const stop = await startCameraScan({
        container: container.current,
        targetUrl,
        signal,
        onReady: () => {
          if (!active()) return;
          setState((value) => value === "recognized" ? value : "scanning");
          showToast("success", "Camera ready. Point it at the product photo.");
        },
        onFound: () => { if (active()) setState("recognized"); },
        onLost: () => {
          if (!active()) return;
          setState("scanning");
        },
        onError: fail,
      });
      if (!active()) stop();
      else current.stop = stop;
    } catch (failure) {
      fail(failure instanceof Error ? failure.message : "Couldn't start the camera. Check camera permissions and try again.");
    }
  }, [product, dispose, showToast]);

  useEffect(() => {
    if (!autoStart || !product || autoStarted.current || state !== "landing") return;
    autoStarted.current = true;
    void start();
  }, [autoStart, product, state, start]);

  function cancel() {
    dispose();
    setSellerOpen(false);
    setState("landing");
  }

  const live = state === "preparing" || state === "scanning" || state === "recognized";
  // Tracking continues while someone reads with their phone lowered.
  const showStory = state === "recognized" || (state === "scanning" && (reading || sellerOpen));
  const ratio = product ? product.image.width / product.image.height : 1;

  return (
    <div className={`fixed inset-0 isolate flex flex-col overflow-hidden ${live ? "bg-[#20201E] text-white" : "bg-[#F5F1E8] text-[#20201E]"}`}>
      <div
        ref={container}
        aria-label="Live camera scan"
        aria-hidden={!live}
        className={`absolute inset-0 ${live ? "" : "invisible"}`}
      />

      <header className={`z-40 flex shrink-0 items-center justify-between gap-3 px-5 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-8 lg:px-14 ${live ? "absolute inset-x-0 top-0 bg-gradient-to-b from-black/80 to-transparent pb-10" : ""}`}>
        <Link
          href={product?.normalHref ?? "/explore"}
          onClick={dispose}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          <ArrowLeft size={19} aria-hidden="true" />
          {product ? "Exit to product" : "Exit scan"}
        </Link>
        {live && (
          <button
            type="button"
            onClick={cancel}
            className="min-h-11 whitespace-nowrap rounded-md bg-[#F5F1E8] px-4 text-sm font-medium text-[#20201E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            Stop camera
          </button>
        )}
      </header>

      {!live && (
        <main className="min-h-0 flex-1 overflow-y-auto px-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-8 lg:px-14">
          {loadError ? (
            <div className="max-w-lg py-12">
              <h1 className="font-display text-4xl">Artwork unavailable</h1>
              <p role="alert" className="my-6 break-words leading-7 text-[#655D54]">{loadError}</p>
              <button type="button" onClick={retry} className={buttonClass}>Try again</button>
            </div>
          ) : !product ? (
            <p role="status" className="pt-12">Loading artwork...</p>
          ) : (
            <div className="grid min-h-full content-start items-center gap-7 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:content-center md:gap-12 xl:gap-20">
              <Image
                src={product.image.dataUrl}
                alt={product.title}
                width={product.image.width}
                height={product.image.height}
                unoptimized
                className="block h-auto max-h-[34svh] w-full object-contain object-left md:max-h-[76svh]"
              />
              <div className="min-w-0">
                <h1 className="font-display break-words text-4xl leading-[1.06] tracking-tight sm:text-5xl xl:text-7xl">
                  {product.title}
                </h1>
                <p className="mt-3 break-words font-medium text-[#655D54]">By {product.seller.name}</p>
                <p className="mt-6 max-w-md text-base leading-relaxed sm:text-lg">
                  Find this image in print or on another screen. Point your camera
                  at it and keep all four corners in view.
                </p>
                {error && (
                  <div role="alert" className="mt-5 max-w-md break-words leading-relaxed text-[#8B3528]">
                    <p>{error}</p>
                    <p className="mt-2">Check camera permissions and close other apps using the camera.</p>
                  </div>
                )}
                <button type="button" onClick={() => void start()} className={`${buttonClass} mt-7`}>
                  <Camera size={21} aria-hidden="true" />
                  {state === "error" ? "Retry scanning" : "Start Scanning"}
                </button>
                <p className="mt-3 text-sm font-medium text-[#655D54]">
                  Camera only. No microphone access needed.
                </p>
              </div>
            </div>
          )}
        </main>
      )}

      {live && !showStory && (
        <div className="pointer-events-none absolute inset-0 z-20">
          {state === "scanning" && (
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)]"
              style={{ aspectRatio: ratio, width: `min(76vw, 680px, ${ratio * 52}svh)` }}
            >
              {[
                "left-0 top-0 border-l-2 border-t-2",
                "right-0 top-0 border-r-2 border-t-2",
                "bottom-0 left-0 border-b-2 border-l-2",
                "bottom-0 right-0 border-b-2 border-r-2",
              ].map((corner) => (
                <span key={corner} className={`absolute size-7 max-h-[35%] max-w-[35%] border-white ${corner}`} />
              ))}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-16 sm:px-8 lg:px-14">
            <p className="font-display truncate text-2xl sm:text-4xl">{product?.title}</p>
            <p role="status" aria-live="polite" className="mt-2 text-base font-medium">
              {state === "preparing"
                ? progress === null
                  ? "Opening the scanner. Allow camera access when prompted."
                  : `Preparing artwork... ${progress}%`
                : "Scanning... Point at the product photo and hold steady."}
            </p>
          </div>
        </div>
      )}
      <AnimatePresence>
        {showStory && product && (
          <ScanProductCard
            key={product.id}
            product={product}
            expanded={reading}
            inView={state === "recognized"}
            onToggle={() => setReading((value) => !value)}
            onMeetSeller={() => setSellerOpen(true)}
          />
        )}
      </AnimatePresence>
      {showStory && sellerOpen && product && (
        <SellerPanel seller={product.seller} onClose={() => setSellerOpen(false)} />
      )}
    </div>
  );
}

export function ScanProductDetails({
  scanId,
  playgroundId,
}: {
  scanId: string;
  playgroundId: string;
}) {
  const { product, error, retry } = useScanProduct(scanId);
  const { showToast } = useToast();

  return (
    <section className="min-h-[80svh] bg-[#F5F1E8] px-6 py-10 text-[#20201E] sm:px-8 lg:px-16 lg:py-16 2xl:px-20">

      <Link
        href={`/playground/${playgroundId}`}
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-[#655D54] transition-colors hover:text-[#20201E] focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <ArrowLeft size={18} aria-hidden="true" />
        Back to exhibition
      </Link>

      {error ? (
        <div role="alert">
          <p className="mb-4">{error}</p>

          <button
            type="button"
            onClick={retry}
            className="rounded-md bg-[#20201E] px-5 py-3 text-sm font-medium text-[#F5F1E8] focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : !product ? (
        <p role="status">Loading artwork...</p>
      ) : (
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] xl:gap-16">

          <div className="min-w-0">

            <Image
              src={product.image.dataUrl}
              alt={product.title}
              width={product.image.width}
              height={product.image.height}
              unoptimized
              className="block h-auto w-full"
            />

          </div>

          <div className="min-w-0 lg:pt-6">

            <h1 className="font-display break-words text-4xl font-normal leading-tight tracking-tight sm:text-5xl xl:text-6xl">
              {product.title}
            </h1>

            <p className="mt-4 text-base font-medium text-[#655D54]">
              By {product.seller.name}
            </p>

            <div className="mt-8">
              <h2 className="text-lg font-medium">
                About this piece
              </h2>

              <p className="mt-3 whitespace-pre-wrap break-words text-base leading-relaxed text-[#655D54] lg:text-lg">
                {product.story}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-5">

              <p className="font-display text-3xl tabular-nums">
                {scanPrice(product.price)}
              </p>

              <button
                type="button"
                onClick={() =>
                  showToast(
                    "error",
                    "Checkout isn't enabled in this demo"
                  )
                }
                className="rounded-md bg-[#20201E] px-8 py-3.5 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                Buy
              </button>

            </div>

            <p className="mt-3 text-sm text-[#655D54]">
              Checkout is not yet available for exhibition pieces.
            </p>

            <ProductQR
              scanId={scanId}
              title={product.title}
              appearance="editorial"
            />

          </div>
        </div>
      )}
    </section>
  );
}