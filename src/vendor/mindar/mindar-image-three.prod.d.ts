import type { Group, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import type { CSS3DRenderer } from "three/addons/renderers/CSS3DRenderer.js";

export class MindARThree {
  constructor(options: {
    container: HTMLElement;
    imageTargetSrc: string;
    maxTrack?: number;
    uiLoading?: string;
    uiScanning?: string;
    uiError?: string;
    warmupTolerance?: number;
    missTolerance?: number;
  });
  scene: Scene;
  camera: PerspectiveCamera;
  renderer: WebGLRenderer;
  cssRenderer: CSS3DRenderer;
  video?: HTMLVideoElement;
  controller?: {
    markerDimensions?: [number, number][] | null;
    stopProcessVideo(): void;
    worker?: Worker;
  };
  _startVideo(): Promise<void>;
  start(): Promise<void>;
  stop(): void;
  addAnchor(index: number): {
    group: Group;
    onTargetFound: (() => void) | null;
    onTargetLost: (() => void) | null;
  };
}
