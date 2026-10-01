"use client";

import { useEffect } from "react";
import type { PlaygroundImage } from "@/lib/playground-types";
import { initializeMindARBackend } from "@/lib/mindar-browser";
import { requireScanCompressionSupport } from "@/lib/scan-compiler-client";

export default function CompilerFrame() {
  useEffect(() => {
    const nonce = new URLSearchParams(location.search).get("nonce");
    if (!nonce || parent === window) return;
    let busy = false;
    let active = true;
    const send = (data: Record<string, unknown>) => { if (active) parent.postMessage({ ...data, nonce }, location.origin); };
    const failure = (error: unknown) => send({ type: "ERROR", message: error instanceof Error ? error.message : "AR image preparation failed. Try another photo." });
    const onError = (event: ErrorEvent) => failure(event.error ?? new Error(event.message));
    const onRejection = (event: PromiseRejectionEvent) => { event.preventDefault(); failure(event.reason); };
    async function compile(image: PlaygroundImage, imageHash: string) {
      try {
        requireScanCompressionSupport();
        await initializeMindARBackend();
        const { Compiler } = await import("@/vendor/mindar/mindar-image.prod.js");
        const source = new Image();
        source.src = image.dataUrl;
        await source.decode();
        if (!active) return;
        const budget = Math.max(112 * 1024, 300 * 1024 - image.dataUrl.length - 8192);
        for (const edge of [512, 384, 256]) {
          const scale = Math.min(1, edge / Math.max(source.naturalWidth, source.naturalHeight));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
          const context = canvas.getContext("2d");
          if (!context) throw new Error("This browser cannot prepare AR image targets.");
          context.drawImage(source, 0, 0, canvas.width, canvas.height);
          const compiler = new Compiler();
          const data = await compiler.compileImageTargets([canvas], (progress) => send({ type: "PROGRESS", progress: Math.round(progress) }));
          if (!active) return;
          const matching = data[0].matchingData.reduce((sum, level) => sum + level.maximaPoints.length + level.minimaPoints.length, 0);
          const tracking = data[0].trackingData.reduce((sum, level) => sum + level.points.length, 0);
          if (matching < 10 || tracking < 4) throw new Error("This photo has too few visual details to track. Choose a photo with texture or background detail; plain backgrounds may not scan reliably.");
          const bytes = new Uint8Array(compiler.exportData());
          if (bytes.length > 4 * 1024 * 1024) continue;
          const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream("gzip"));
          const gzip = new Uint8Array(await new Response(stream).arrayBuffer());
          let binary = "";
          for (let start = 0; start < gzip.length; start += 8192) binary += String.fromCharCode(...gzip.subarray(start, start + 8192));
          const gzipBase64 = btoa(binary);
          if (gzipBase64.length > budget) continue;
          send({ type: "COMPILED", target: { gzipBase64, imageHash, width: image.width, height: image.height } });
          return;
        }
        throw new Error("The AR target does not fit the demo storage budget. Try a simpler detailed photo with a smaller file size.");
      } catch (error) { failure(error); }
    }
    const message = (event: MessageEvent) => {
      if (event.origin !== location.origin || event.source !== parent || event.data?.nonce !== nonce || event.data.type !== "COMPILE" || busy) return;
      busy = true;
      const image = event.data.image as PlaygroundImage | undefined;
      if (!image?.dataUrl?.startsWith("data:image/") || image.dataUrl.length > 1_500_000) { failure(new Error("Invalid product image.")); return; }
      void compile(image, String(event.data.imageHash));
    };
    window.addEventListener("message", message);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    send({ type: "COMPILER_READY" });
    return () => { active = false; window.removeEventListener("message", message); window.removeEventListener("error", onError); window.removeEventListener("unhandledrejection", onRejection); };
  }, []);
  return null;
}
