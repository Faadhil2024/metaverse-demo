import type { PlaygroundImage } from "@/lib/playground-types";
import type { CompiledScanTarget } from "@/lib/scan-types";

const compiled = new Map<string, CompiledScanTarget>();

export function requireScanCompressionSupport() {
  if (typeof CompressionStream === "undefined" || typeof DecompressionStream === "undefined") {
    throw new Error("This browser cannot prepare AR targets. Use Safari 16.4 or newer, or a current Chrome or Firefox browser.");
  }
}

export async function compileScanTarget(image: PlaygroundImage, onProgress?: (progress: number) => void, signal?: AbortSignal): Promise<CompiledScanTarget> {
  if (signal?.aborted) throw new DOMException("Compilation canceled.", "AbortError");
  requireScanCompressionSupport();
  if (!window.isSecureContext || !crypto.subtle) throw new Error("AR preparation requires HTTPS or localhost. Open the secure site and try again.");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(image.dataUrl));
  const imageHash = Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
  const cached = compiled.get(imageHash);
  if (cached) { onProgress?.(100); return cached; }
  const result = await new Promise<CompiledScanTarget>((resolve, reject) => {
    const frame = document.createElement("iframe");
    const nonce = crypto.randomUUID();
    frame.src = `/ar/compiler?nonce=${nonce}`;
    frame.title = "Preparing AR image target";
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    frame.style.cssText = "position:fixed;width:1px;height:1px;left:-100px;top:0;border:0;pointer-events:none;";
    const cleanup = () => { clearTimeout(timeout); window.removeEventListener("message", message); signal?.removeEventListener("abort", abort); frame.remove(); };
    const fail = (error: Error) => { cleanup(); reject(error); };
    const abort = () => fail(new DOMException("Compilation canceled.", "AbortError"));
    const timeout = window.setTimeout(() => fail(new Error("Preparing this image took too long. Try a smaller, detailed photo.")), 180_000);
    const message = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== frame.contentWindow || event.data?.nonce !== nonce) return;
      if (event.data.type === "COMPILER_READY") frame.contentWindow?.postMessage({ type: "COMPILE", nonce, image, imageHash }, location.origin);
      if (event.data.type === "PROGRESS") onProgress?.(Number(event.data.progress));
      if (event.data.type === "COMPILED") { cleanup(); resolve(event.data.target as CompiledScanTarget); }
      if (event.data.type === "ERROR") fail(new Error(String(event.data.message || "Could not prepare this photo for AR.")));
    };
    window.addEventListener("message", message);
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) { abort(); return; }
    document.body.appendChild(frame);
  });
  if (compiled.size >= 6) compiled.delete(compiled.keys().next().value!);
  compiled.set(imageHash, result);
  return result;
}

export async function targetBlobUrl(target: CompiledScanTarget): Promise<string> {
  requireScanCompressionSupport();
  const bytes = Uint8Array.from(atob(target.gzipBase64), (character) => character.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const buffer = await new Response(stream).arrayBuffer();
  return URL.createObjectURL(new Blob([buffer], { type: "application/octet-stream" }));
}
