"use client";

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import Link from "next/link";
import { useToast } from "@/components/ui/ToastProvider";
import ScanLink from "./ScanLink";

export default function ProductQR({
  scanId,
  title,
  appearance = "default",
}: {
  scanId: string;
  title: string;
  appearance?: "default" | "editorial" | "handoff";
}) {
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

        await QRCode.toCanvas(canvas.current, href, {
          width: 200,
          margin: 3,
          errorCorrectionLevel: "M",
        });

        if (active) setReady(true);
      } catch {
        if (!active) return;

        setFailed(true);

        showToast(
          "error",
          "Couldn't draw the QR code. You can still open or copy the scan link."
        );
      }
    }

    void draw();

    return () => {
      active = false;
    };
  }, [scanId, showToast, attempt]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);

      showToast("success", "Scan link copied.");
    } catch {
      showToast(
        "error",
        "Couldn't copy the link. Select the scan address below to copy it manually."
      );
    }
  }

  function download() {
    try {
      if (!canvas.current || !ready) {
        throw new Error();
      }

      const link = document.createElement("a");

      link.href = canvas.current.toDataURL("image/png");
      link.download = `scan-${scanId}.png`;
      link.click();

      showToast("success", "QR download started.");
    } catch {
      showToast(
        "error",
        "Couldn't download the QR code. Please try again."
      );
    }
  }

  if (appearance === "handoff") {
    const local = url && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(url).hostname);
    return (
      <section aria-label="Continue on your phone" className="mt-6 hidden items-center gap-5 md:flex">
        <canvas
          ref={canvas}
          aria-label={`QR code opening the scan page for ${title}`}
          role="img"
          className={`size-36 shrink-0 bg-white ${ready && !local ? "" : "hidden"}`}
        />
        <div className="max-w-xs">
          <h2 className="font-display text-2xl">View in AR</h2>
          {local ? (
            <p className="mt-2 text-sm leading-6 text-[#655D54]">
              Open the deployed HTTPS site to scan from a phone. This link only works on this computer.
            </p>
          ) : failed ? (
            <button type="button" onClick={() => setAttempt((value) => value + 1)}
              className="min-h-11 underline focus-visible:outline-2 focus-visible:outline-offset-4">
              Retry QR
            </button>
          ) : (
            <p role="status" className="mt-2 text-base leading-6 text-[#655D54]">
              {ready
                ? "Scan the code with your phone, tap Start Scanning, then aim at the artwork on this screen."
                : "Preparing QR code..."}
            </p>
          )}
          {url && !local && (
            <button type="button" onClick={copy} className="min-h-11 text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">
              Copy phone link
            </button>
          )}
          {failed && url && <a className="block break-all underline" href={url}>{url}</a>}
        </div>
      </section>
    );
  }

  // Editorial appearance for the redesigned artwork page.
  if (appearance === "editorial") {
    return (
      <section
        aria-label={`Scan QR code for ${title}`}
        className="mt-12 pt-8"
      >
        <h2 className="font-display text-3xl font-normal">
          Experience in AR
        </h2>

        <p className="mt-3 text-base leading-relaxed text-[#655D54]">
          Open the artwork here, or scan the code with another device.
        </p>

        <div className="mt-6 flex flex-wrap items-start gap-6">

          <canvas
            ref={canvas}
            aria-label={`QR code opening the scan page for ${title}`}
            role="img"
            className={`h-[200px] w-[200px] max-w-full bg-white ${
              ready ? "" : "hidden"
            }`}
          />

          {!ready && (
            <p role="status" className="text-sm text-[#655D54]">
              {failed
                ? "QR code unavailable."
                : "Preparing QR code..."}
            </p>
          )}

          <div className="flex min-w-0 flex-col items-start gap-4">

            <Link
              href={`/scan/${encodeURIComponent(scanId)}`}
              className="inline-flex whitespace-nowrap rounded-md bg-[#20201E] px-5 py-3 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#44403A] focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <span className="md:hidden">Open AR scanner</span>
              <span className="hidden md:inline">Explore artwork</span>
            </Link>

            <button
              type="button"
              onClick={copy}
              disabled={!url}
              className="text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50"
            >
              Copy link
            </button>

            <button
              type="button"
              onClick={download}
              disabled={!ready}
              className="text-sm font-medium underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 disabled:opacity-50"
            >
              Download QR
            </button>

            {failed && (
              <button
                type="button"
                onClick={() =>
                  setAttempt((value) => value + 1)
                }
                className="text-sm font-medium underline focus-visible:outline-2 focus-visible:outline-offset-4"
              >
                Retry QR
              </button>
            )}

          </div>
        </div>

        {url && (
          <a
            href={url}
            className="mt-5 block break-all text-sm text-[#855135] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            {url}
          </a>
        )}

        {url && (
  <p className="mt-4 text-sm leading-relaxed text-[#655D54]">
    {["localhost", "127.0.0.1", "[::1]"].includes(
      new URL(url).hostname
    )
      ? "Phone scanning becomes available when this website is deployed publicly."
      : "Scan with your phone or open the AR experience on this device."}
  </p>
)}

      </section>
    );
  }

  // Default appearance retained for existing pages.
  return (
    <section
      aria-label={`Scan QR code for ${title}`}
      className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      <h2 className="font-display text-xl">
        Take this story into AR
      </h2>

      <p className="mt-2 text-sm text-[var(--text-muted)]">
        Open this QR on your phone, then point the camera
        at the product photo shown here.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-5">

        <canvas
          ref={canvas}
          aria-label={`QR code opening the scan page for ${title}`}
          role="img"
          className={`h-[200px] w-[200px] rounded-xl bg-white ${
            ready ? "" : "hidden"
          }`}
        />

        {!ready && (
          <p
            role="status"
            className="text-sm text-[var(--text-muted)]"
          >
            {failed
              ? "QR unavailable."
              : "Preparing QR code..."}
          </p>
        )}

        <div className="flex flex-wrap gap-2">

          <ScanLink scanId={scanId} title={title} />

          <button
            type="button"
            onClick={copy}
            disabled={!url}
            className="rounded-full border border-[var(--border)] px-3 py-2 text-xs disabled:opacity-50"
          >
            Copy link
          </button>

          <button
            type="button"
            onClick={download}
            disabled={!ready}
            className="rounded-full border border-[var(--border)] px-3 py-2 text-xs disabled:opacity-50"
          >
            Download QR
          </button>

          {failed && (
            <button
              type="button"
              onClick={() =>
                setAttempt((value) => value + 1)
              }
              className="rounded-full border border-[var(--border)] px-3 py-2 text-xs"
            >
              Retry QR
            </button>
          )}

        </div>
      </div>

      {url && (
        <a
          href={url}
          className="mt-4 block break-all text-xs text-[var(--accent)] underline underline-offset-4"
        >
          {url}
        </a>
      )}

      <p className="mt-3 text-xs leading-5 text-[var(--text-muted)]">
        Use a public HTTPS address to scan on another device.
        A localhost QR only works on this device, not your phone.
      </p>

    </section>
  );
}