export const CAMERA_CHANNEL = "scan-camera-v1";

export type CameraHostMessage =
  | { channel: typeof CAMERA_CHANNEL; nonce: string; type: "START"; targetUrl: string }
  | { channel: typeof CAMERA_CHANNEL; nonce: string; type: "STOP" };

export type CameraEngineMessage =
  | { channel: typeof CAMERA_CHANNEL; nonce: string; type: "READY"; phase: "engine" | "scanning" }
  | { channel: typeof CAMERA_CHANNEL; nonce: string; type: "FOUND" | "LOST" }
  | { channel: typeof CAMERA_CHANNEL; nonce: string; type: "ERROR"; message: string };

export type CameraScanOptions = {
  container: HTMLElement;
  targetUrl: string;
  onFound: () => void;
  onLost: () => void;
  onReady: () => void;
  onError: (message: string) => void;
  signal: AbortSignal;
};

export function validateCameraTarget(targetUrl: string, origin: string): string {
  const url = new URL(targetUrl, origin);
  const isTarget = (url.protocol === "http:" || url.protocol === "https:")
    && /^\/api\/scan\/[^/]+\/target\/?$/.test(url.pathname);
  if (url.origin !== origin || url.username || url.password || (!isTarget && url.protocol !== "blob:")) {
    throw new Error("This scan target is not a supported same-origin target.");
  }
  return url.href;
}

export function isCameraMessage(value: unknown, nonce: string): value is CameraEngineMessage | CameraHostMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  if (message.channel !== CAMERA_CHANNEL || message.nonce !== nonce) return false;
  switch (message.type) {
    case "START": return typeof message.targetUrl === "string";
    case "READY": return message.phase === "engine" || message.phase === "scanning";
    case "ERROR": return typeof message.message === "string";
    case "STOP":
    case "FOUND":
    case "LOST": return true;
    default: return false;
  }
}

export async function startCameraScan(options: CameraScanOptions): Promise<() => void> {
  const { container, signal, onFound, onLost, onReady, onError } = options;
  if (signal.aborted) throw new DOMException("Camera scan cancelled.", "AbortError");
  let targetUrl: string;
  try {
    targetUrl = validateCameraTarget(options.targetUrl, window.location.origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The scan target is invalid.";
    onError(message);
    throw new Error(message);
  }
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
  const iframe = document.createElement("iframe");
  iframe.title = "Image scan camera";
  iframe.allow = "camera 'self'";
  iframe.referrerPolicy = "same-origin";
  iframe.src = `/ar/camera#${nonce}`;
  Object.assign(iframe.style, { display: "block", width: "100%", height: "100%", border: "0", background: "transparent" });

  return new Promise<() => void>((resolve, reject) => {
    let disposed = false;
    let started = false;
    let ready = false;
    const send = (message: CameraHostMessage) => iframe.contentWindow?.postMessage(message, window.location.origin);
    const cleanup = () => {
      if (disposed) return;
      disposed = true;
      clearTimeout(timeout);
      window.removeEventListener("message", receive);
      window.removeEventListener("pagehide", abort);
      document.removeEventListener("visibilitychange", visibility);
      signal.removeEventListener("abort", abort);
      iframe.removeEventListener("error", loadError);
      try {
        iframe.contentWindow?.dispatchEvent(new Event("scan-camera-stop"));
        send({ channel: CAMERA_CHANNEL, nonce, type: "STOP" });
      } catch {
        return;
      } finally {
        iframe.remove();
        if (!ready) reject(new DOMException("Camera scan cancelled.", "AbortError"));
      }
    };
    const fail = (message: string) => {
      if (disposed) return;
      reject(new Error(message));
      cleanup();
      onError(message);
    };
    const abort = () => cleanup();
    const visibility = () => {
      if (document.visibilityState === "hidden") fail("Camera paused because this page is hidden. Tap Start to scan again.");
    };
    const loadError = () => fail("The camera runtime could not load. Check your connection and try again.");
    const receive = (event: MessageEvent<unknown>) => {
      if (disposed || event.origin !== window.location.origin || event.source !== iframe.contentWindow || !isCameraMessage(event.data, nonce)) return;
      const message = event.data;
      if (message.type === "READY" && message.phase === "engine" && !started) {
        started = true;
        send({ channel: CAMERA_CHANNEL, nonce, type: "START", targetUrl });
      } else if (message.type === "READY" && message.phase === "scanning" && started && !ready) {
        ready = true;
        clearTimeout(timeout);
        resolve(cleanup);
        onReady();
      } else if (message.type === "FOUND" && ready) {
        onFound();
      } else if (message.type === "LOST" && ready) {
        onLost();
      } else if (message.type === "ERROR") {
        fail(message.message);
      }
    };
    const timeout = window.setTimeout(() => fail("Camera startup timed out. Allow camera access in your browser, then tap Start to retry."), 45_000);
    window.addEventListener("message", receive);
    window.addEventListener("pagehide", abort);
    document.addEventListener("visibilitychange", visibility);
    signal.addEventListener("abort", abort, { once: true });
    iframe.addEventListener("error", loadError);
    try {
      container.appendChild(iframe);
    } catch {
      fail("The camera view could not be opened. Please try again.");
    }
    if (signal.aborted) abort();
    else visibility();
  });
}
