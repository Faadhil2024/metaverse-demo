"use client";

import { useEffect, useRef } from "react";
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { MindARThree } from "@/vendor/mindar/mindar-image-three.prod.js";
import { initializeMindARBackend } from "@/lib/mindar-browser";
import {
  CAMERA_CHANNEL,
  isCameraMessage,
  validateCameraTarget,
  type CameraEngineMessage,
} from "@/lib/scan-camera-client";

function cameraError(error: unknown): string {
  const name = error instanceof Error || error instanceof DOMException ? error.name : "";
  if (!window.isSecureContext) return "Camera access requires HTTPS (or localhost). Open the secure version of this page.";
  if (name === "NotAllowedError" || name === "SecurityError") return "Camera permission was blocked. Allow camera access in your browser settings, then tap Start again.";
  if (name === "NotFoundError" || name === "DevicesNotFoundError") return "No camera was found. Connect a camera or try a phone with a camera.";
  if (name === "NotReadableError" || name === "TrackStartError") return "The camera is busy or unavailable. Close other camera apps and try again.";
  if (name === "OverconstrainedError") return "This camera cannot provide a supported video stream. Try another camera or browser.";
  if (error instanceof Error && error.message) return error.message;
  return "The image scanner could not start. Reload this page and tap Start to try again.";
}

function abortable<T>(operation: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(new DOMException("Camera scan cancelled.", "AbortError"));
    signal.addEventListener("abort", abort, { once: true });
    operation.then(
      (value) => { signal.removeEventListener("abort", abort); resolve(value); },
      (error: unknown) => { signal.removeEventListener("abort", abort); reject(error); },
    );
    if (signal.aborted) abort();
  });
}

export default function CameraRuntime() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const nonce = window.location.hash.slice(1);
    if (!container || window.parent === window || !/^[a-f0-9]{32}$/.test(nonce)) return;
    const lifetime = new AbortController();
    const { signal } = lifetime;
    let started = false;
    let stopped = false;
    let sdk: MindARThree | undefined;
    let video: HTMLVideoElement | undefined;
    let stream: MediaStream | undefined;
    let targetObjectUrl: string | undefined;
    let overlay: Group | undefined;
    const disposables: Array<{ dispose: () => void }> = [];
    const releaseListeners: Array<() => void> = [];
    const oldBodyBackground = document.body.style.background;
    const oldBodyMargin = document.body.style.margin;
    const oldBodyOverflow = document.body.style.overflow;
    document.body.style.background = "transparent";
    document.body.style.margin = "0";
    document.body.style.overflow = "hidden";

    const post = (message: CameraEngineMessage) => window.parent.postMessage(message, window.location.origin);
    const attempt = (action: () => void) => {
      try { action(); } catch { return; }
    };
    const stop = () => {
      if (stopped) return;
      stopped = true;
      lifetime.abort();
      releaseListeners.splice(0).forEach((release) => attempt(release));
      attempt(() => sdk?.renderer.setAnimationLoop(null));
      attempt(() => sdk?.controller?.stopProcessVideo());
      attempt(() => sdk?.stop());
      attempt(() => sdk?.controller?.worker?.terminate());
      stream?.getTracks().forEach((track) => attempt(() => track.stop()));
      const sdkStream = sdk?.video?.srcObject;
      if (sdkStream instanceof MediaStream) sdkStream.getTracks().forEach((track) => attempt(() => track.stop()));
      attempt(() => video?.pause());
      if (video) {
        video.srcObject = null;
        video.remove();
      }
      overlay?.removeFromParent();
      disposables.splice(0).forEach((resource) => attempt(() => resource.dispose()));
      attempt(() => sdk?.renderer.dispose());
      attempt(() => sdk?.renderer.forceContextLoss());
      sdk?.renderer.domElement.remove();
      sdk?.cssRenderer.domElement.remove();
      if (targetObjectUrl) URL.revokeObjectURL(targetObjectUrl);
    };
    const fail = (error: unknown) => {
      if (stopped) return;
      post({ channel: CAMERA_CHANNEL, nonce, type: "ERROR", message: cameraError(error) });
      stop();
    };
    const pause = () => fail(new Error("Camera paused because this page is hidden. Tap Start to scan again."));
    const visibility = () => { if (document.visibilityState === "hidden") pause(); };
    const windowError = (event: ErrorEvent) => {
      if (started && !stopped) fail(event.error ?? new Error(event.message || "The image tracking engine encountered an error."));
    };
    const rejected = (event: PromiseRejectionEvent) => {
      if (started && !stopped) {
        event.preventDefault();
        fail(event.reason);
      }
    };

    const start = async (targetUrl: string) => {
      if (started || stopped) return;
      started = true;
      try {
        if (!window.isSecureContext) throw new Error("Camera access requires HTTPS (or localhost).");
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Camera access is not supported in this browser. Try a current Safari or Chrome browser over HTTPS.");
        if (document.visibilityState === "hidden") throw new Error("Camera paused because this page is hidden. Tap Start to scan again.");
        const url = validateCameraTarget(targetUrl, window.location.origin);
        const response = await fetch(url, { signal, credentials: "same-origin", redirect: "error" });
        if (!response.ok) throw new Error(`The scan target could not be loaded (${response.status}). Reopen the scan link and try again.`);
        if (/(?:text\/|application\/json)/i.test(response.headers.get("content-type") ?? "")) throw new Error("The scan target is invalid. Ask the owner to publish the image again.");
        const target = await response.blob();
        signal.throwIfAborted();
        if (!target.size || target.size > 4 * 1024 * 1024) throw new Error("The scan target is empty or too large. Ask the owner to publish the image again.");
        targetObjectUrl = URL.createObjectURL(target);
        await initializeMindARBackend();
        signal.throwIfAborted();
        const runtime = new MindARThree({
          container,
          imageTargetSrc: targetObjectUrl,
          maxTrack: 1,
          uiLoading: "no",
          uiScanning: "no",
          uiError: "no",
        });
        sdk = runtime;
        runtime.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        runtime.renderer.outputColorSpace = SRGBColorSpace;
        Object.assign(runtime.renderer.domElement.style, { position: "absolute", zIndex: "1", pointerEvents: "none" });
        Object.assign(runtime.cssRenderer.domElement.style, { position: "absolute", zIndex: "2", pointerEvents: "none" });
        runtime._startVideo = async () => {
          const element = document.createElement("video");
          video = element;
          runtime.video = element;
          element.autoplay = true;
          element.muted = true;
          element.playsInline = true;
          element.setAttribute("playsinline", "");
          element.setAttribute("webkit-playsinline", "");
          Object.assign(element.style, { position: "absolute", top: "0", left: "0", zIndex: "0", maxWidth: "none", maxHeight: "none" });
          container.appendChild(element);
          const acquisition = navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } });
          acquisition.then((acquired) => {
            if (signal.aborted) acquired.getTracks().forEach((track) => track.stop());
          }, () => undefined);
          const acquired = await abortable(acquisition, signal);
          if (signal.aborted) {
            acquired.getTracks().forEach((track) => track.stop());
            signal.throwIfAborted();
          }
          stream = acquired;
          for (const track of acquired.getVideoTracks()) {
            const ended = () => fail(new Error("The camera stream ended. Check camera access and tap Start again."));
            track.addEventListener("ended", ended);
            releaseListeners.push(() => track.removeEventListener("ended", ended));
          }
          const metadata = new Promise<void>((resolve, reject) => {
            const release = () => {
              element.removeEventListener("loadedmetadata", loaded);
              element.removeEventListener("error", error);
              signal.removeEventListener("abort", cancelled);
            };
            const loaded = () => { release(); resolve(); };
            const error = () => { release(); reject(new Error("The camera video could not be loaded. Try another browser.")); };
            const cancelled = () => { release(); reject(new DOMException("Camera scan cancelled.", "AbortError")); };
            element.addEventListener("loadedmetadata", loaded, { once: true });
            element.addEventListener("error", error, { once: true });
            signal.addEventListener("abort", cancelled, { once: true });
            element.srcObject = acquired;
            if (element.readyState >= HTMLMediaElement.HAVE_METADATA) loaded();
            if (signal.aborted) cancelled();
          });
          await metadata;
          await abortable(element.play(), signal);
          signal.throwIfAborted();
          element.width = element.videoWidth;
          element.height = element.videoHeight;
        };

        const anchor = runtime.addAnchor(0);
        const heldOverlay = new Group();
        overlay = heldOverlay;
        heldOverlay.matrixAutoUpdate = false;
        heldOverlay.visible = false;
        runtime.scene.add(heldOverlay);
        let tracked = false;
        let lostAt = 0;
        let hasPose = false;
        anchor.onTargetFound = () => {
          if (stopped) return;
          tracked = true;
          lostAt = 0;
          post({ channel: CAMERA_CHANNEL, nonce, type: "FOUND" });
        };
        anchor.onTargetLost = () => {
          if (stopped) return;
          tracked = false;
          lostAt = performance.now();
          post({ channel: CAMERA_CHANNEL, nonce, type: "LOST" });
        };
        releaseListeners.push(() => { anchor.onTargetFound = null; anchor.onTargetLost = null; });
        await abortable(runtime.start(), signal);
        signal.throwIfAborted();
        const dimensions = runtime.controller?.markerDimensions?.[0];
        const height = dimensions && dimensions[0] > 0 && dimensions[1] > 0 ? dimensions[1] / dimensions[0] : 1;
        const planeGeometry = new PlaneGeometry(1, height);
        const planeMaterial = new MeshBasicMaterial({ color: "#ff6b4a", transparent: true, opacity: 0.09, depthWrite: false, side: DoubleSide });
        const plane = new Mesh(planeGeometry, planeMaterial);
        plane.position.z = 0.002;
        heldOverlay.add(plane);
        const cornerSize = Math.min(1, height) * 0.16;
        const positions: number[] = [];
        for (const x of [-0.5, 0.5]) {
          for (const y of [-height / 2, height / 2]) {
            positions.push(x, y - Math.sign(y) * cornerSize, 0.004, x, y, 0.004);
            positions.push(x, y, 0.004, x - Math.sign(x) * cornerSize, y, 0.004);
          }
        }
        const cornerGeometry = new BufferGeometry();
        cornerGeometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
        const cornerMaterial = new LineBasicMaterial({ color: "#ff6b4a", transparent: true, opacity: 0.8, depthWrite: false });
        heldOverlay.add(new LineSegments(cornerGeometry, cornerMaterial));
        disposables.push(planeGeometry, planeMaterial, cornerGeometry, cornerMaterial);
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        runtime.renderer.setAnimationLoop(() => {
          if (stopped) return;
          if (tracked && anchor.group.visible) {
            anchor.group.updateWorldMatrix(true, false);
            heldOverlay.matrix.copy(anchor.group.matrixWorld);
            heldOverlay.matrixWorldNeedsUpdate = true;
            hasPose = true;
          }
          const opacity = tracked ? 1 : motion.matches ? 0 : Math.max(0, 1 - (performance.now() - lostAt) / 200);
          heldOverlay.visible = hasPose && opacity > 0;
          planeMaterial.opacity = opacity * 0.09;
          cornerMaterial.opacity = opacity * 0.8;
          runtime.renderer.render(runtime.scene, runtime.camera);
        });
        post({ channel: CAMERA_CHANNEL, nonce, type: "READY", phase: "scanning" });
        if (tracked) post({ channel: CAMERA_CHANNEL, nonce, type: "FOUND" });
      } catch (error) {
        if (!signal.aborted) fail(error);
      }
    };

    const receive = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent || !isCameraMessage(event.data, nonce)) return;
      if (event.data.type === "START") void start(event.data.targetUrl);
      else if (event.data.type === "STOP") stop();
    };
    window.addEventListener("message", receive);
    window.addEventListener("pagehide", pause);
    window.addEventListener("scan-camera-stop", stop);
    window.addEventListener("error", windowError);
    window.addEventListener("unhandledrejection", rejected);
    document.addEventListener("visibilitychange", visibility);
    post({ channel: CAMERA_CHANNEL, nonce, type: "READY", phase: "engine" });
    return () => {
      stop();
      window.removeEventListener("message", receive);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("scan-camera-stop", stop);
      window.removeEventListener("error", windowError);
      window.removeEventListener("unhandledrejection", rejected);
      document.removeEventListener("visibilitychange", visibility);
      document.body.style.background = oldBodyBackground;
      document.body.style.margin = oldBodyMargin;
      document.body.style.overflow = oldBodyOverflow;
    };
  }, []);

  return <div ref={containerRef} aria-label="Live scan camera" style={{ position: "fixed", inset: 0, overflow: "hidden", isolation: "isolate", background: "transparent" }} />;
}
