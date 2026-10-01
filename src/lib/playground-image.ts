import { MAX_IMAGE_EDGE, type PlaygroundImage } from "@/lib/playground-types";
import { MAX_SCAN_IMAGE_BYTES } from "@/lib/scan-types";

export async function preparePlaygroundImage(file: File): Promise<PlaygroundImage> {
  if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) {
    throw new Error("Choose a JPEG, PNG, WebP, AVIF or GIF image.");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Couldn't decode that image. Try another file."));
      image.src = url;
    });
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    let width = Math.max(1, Math.floor(image.naturalWidth * scale));
    let height = Math.max(1, Math.floor(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image processing is unavailable in this browser.");
    for (;;) {
      canvas.width = width;
      canvas.height = height;
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      if (new TextEncoder().encode(dataUrl).byteLength <= MAX_SCAN_IMAGE_BYTES) {
        return { dataUrl, width, height };
      }
      if (width === 1 && height === 1) throw new Error("Couldn't compress this image below 300 KB.");
      width = Math.max(1, Math.floor(width * 0.8));
      height = Math.max(1, Math.floor(height * 0.8));
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}
