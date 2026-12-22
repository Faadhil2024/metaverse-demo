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
const buttonClass = "rounded-full bg-[var(--accent)] px-6 py-3 text-sm font-medium text-[#14121a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]";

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
          setSellerOpen(false);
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
  if (
    !autoStart ||
    !product ||
    autoStarted.current ||
    state !== "landing"
  ) {
    return;
  }

  autoStarted.current = true;
  void start();
}, [autoStart, product, state, start]);

  function cancel() {
    dispose();
    setSellerOpen(false);
    setState("landing");
  }

  const live = state === "preparing" || state === "scanning" || state === "recognized";
  return (
    <div className="fixed inset-0 isolate overflow-hidden bg-[#14121a] text-[#f2efea]">
      <div ref={container} aria-label="Live camera scan" className={`absolute inset-0 ${live ? "" : "invisible"}`} />
      <header className="absolute inset-x-0 top-0 z-40 flex items-center justify-between gap-4 bg-gradient-to-b from-black/70 to-transparent p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <Link href={product?.normalHref ?? "/explore"} onClick={dispose} className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/45 px-4 py-2 text-sm"><ArrowLeft size={16} aria-hidden="true" />{product ? "Exit to product" : "Exit scan"}</Link>
        {live && <button type="button" onClick={cancel} className="rounded-full border border-white/25 bg-black/45 px-4 py-2 text-sm">Stop camera</button>}
      </header>
      {!live && (
        <main className="flex h-full flex-col items-center justify-center overflow-y-auto px-6 pb-8 pt-24 text-center">
          {loadError ? <div className="max-w-md"><h1 className="font-display text-3xl">Product unavailable</h1><p role="alert" className="my-5 text-sm text-[#b4afbd]">{loadError}</p><button type="button" onClick={retry} className={buttonClass}>Try again</button></div> : !product ? <p role="status">Loading product...</p> : (
            <div className="w-full max-w-md">
              <Image src={product.image.dataUrl} alt={product.title} width={product.image.width} height={product.image.height} unoptimized className="mx-auto max-h-[28dvh] w-auto max-w-full rounded-2xl object-contain" />
              <p className="mt-5 text-[10px] uppercase tracking-[0.2em] text-[var(--accent)]">Discover the story</p>
              <h1 className="mt-2 break-words font-display text-3xl">{product.title}</h1>
              <p className="mt-3 text-sm leading-6 text-[#b4afbd]">Point your camera at this product photo, on another screen or in print. Keep the whole photo in view with good lighting.</p>
              {error && <div role="alert" className="mt-4 rounded-xl border border-red-400/40 p-3 text-sm"><p>{error}</p><p className="mt-2 text-[#b4afbd]">Allow camera access in your browser settings. Use HTTPS on phones, close other camera apps, and try again.</p></div>}
              <button type="button" onClick={() => void start()} className={`${buttonClass} mx-auto mt-6 inline-flex items-center gap-2`}><Camera size={19} aria-hidden="true" />{state === "error" ? "Retry scanning" : "Start Scanning"}</button>
              <p className="mt-3 text-xs text-[#b4afbd]">Camera starts only when you tap. No microphone is used.</p>
            </div>
          )}
        </main>
      )}
      {live && state !== "recognized" && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-5 px-6">
          <div aria-hidden="true" className="h-[min(48vw,28dvh)] w-[min(65vw,320px)] rounded-3xl border-2 border-white/75 shadow-[0_0_0_9999px_#00000020]" />
          <p role="status" aria-live="polite" className="max-w-sm rounded-2xl bg-black/70 px-5 py-3 text-center text-sm">{state === "preparing" ? progress === null ? "Preparing scanner... Allow camera access when asked." : `Preparing photo target... ${progress}%` : "Scanning... Point at the product photo and hold steady."}</p>
        </div>
      )}
      <AnimatePresence>{state === "recognized" && product && <ScanProductCard key={product.id} product={product} onMeetSeller={() => setSellerOpen(true)} />}</AnimatePresence>
      {state === "recognized" && sellerOpen && product && <SellerPanel seller={product.seller} onClose={() => setSellerOpen(false)} />}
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