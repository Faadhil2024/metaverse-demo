"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { useToast } from "@/components/ui/ToastProvider";
import ScanLink from "./ScanLink";

export default function ProductQR({ scanId, title }: { scanId: string; title: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [url, setUrl] = useState("");
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;
    async function draw() {
      const href = `${window.location.origin}/scan/${encodeURIComponent(scanId)}`;
      setUrl(href);
      setReady(false);
      setFailed(false);
      try {
        if (!canvas.current) return;
        await QRCode.toCanvas(canvas.current, href, { width: 200, margin: 3, errorCorrectionLevel: "M" });
        if (active) setReady(true);
      } catch {
        if (!active) return;
        setFailed(true);
        showToast("error", "Couldn't draw the QR code. You can still open or copy the scan link.");
      }
    }
    void draw();
    return () => { active = false; };
  }, [scanId, showToast, attempt]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      showToast("success", "Scan link copied.");
    } catch {
      showToast("error", "Couldn't copy the link. Select the scan address below to copy it manually.");
    }
  }

  function download() {
    try {
      if (!canvas.current || !ready) throw new Error();
      const link = document.createElement("a");
      link.href = canvas.current.toDataURL("image/png");
      link.download = `scan-${scanId}.png`;
      link.click();
      showToast("success", "QR download started.");
    } catch {
      showToast("error", "Couldn't download the QR code. Please try again.");
    }
  }

  return (
    <section aria-label={`Scan QR code for ${title}`} className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
      <h2 className="font-display text-xl">Take this story into AR</h2>
      <p className="mt-2 text-sm text-[var(--text-muted)]">Open this QR on your phone, then point the camera at the product photo shown here.</p>
      <div className="mt-4 flex flex-wrap items-center gap-5">
        <canvas ref={canvas} aria-label={`QR code opening the scan page for ${title}`} role="img" className={`h-[200px] w-[200px] rounded-xl bg-white ${ready ? "" : "hidden"}`} />
        {!ready && <p role="status" className="text-sm text-[var(--text-muted)]">{failed ? "QR unavailable." : "Preparing QR code..."}</p>}
        <div className="flex flex-wrap gap-2">
          <ScanLink scanId={scanId} title={title} />
          <button type="button" onClick={copy} disabled={!url} className="rounded-full border border-[var(--border)] px-3 py-2 text-xs disabled:opacity-50">Copy link</button>
          <button type="button" onClick={download} disabled={!ready} className="rounded-full border border-[var(--border)] px-3 py-2 text-xs disabled:opacity-50">Download QR</button>
          {failed && <button type="button" onClick={() => setAttempt((value) => value + 1)} className="rounded-full border border-[var(--border)] px-3 py-2 text-xs">Retry QR</button>}
        </div>
      </div>
      {url && <a href={url} className="mt-4 block break-all text-xs text-[var(--accent)] underline underline-offset-4">{url}</a>}
      <p className="mt-3 text-xs leading-5 text-[var(--text-muted)]">Use a public HTTPS address to scan on another device. A localhost QR only works on this device, not your phone.</p>
    </section>
  );
}
