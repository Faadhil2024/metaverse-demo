export type CompiledImageData = {
  matchingData: { maximaPoints: unknown[]; minimaPoints: unknown[] }[];
  trackingData: { points: unknown[] }[];
};

export class Compiler {
  compileImageTargets(images: (HTMLImageElement | HTMLCanvasElement)[], onProgress: (progress: number) => void): Promise<CompiledImageData[]>;
  exportData(): Uint8Array;
  importData(buffer: ArrayBuffer): CompiledImageData[];
}
