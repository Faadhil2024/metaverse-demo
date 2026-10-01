import { chromium } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createSeedPlayground } from "../src/lib/playground-seed.ts";

const origin = process.env.PLAYGROUND_TEST_URL ?? "http://127.0.0.1:3000";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const response = await fetch(`${origin}/ar/compiler`);
if (!response.ok) throw new Error("Start the local server before compiling demo targets.");
const playground = await createSeedPlayground();
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => console.error(error.message));
  page.on("console", (message) => { if (["warning", "error"].includes(message.type())) console.error(message.text()); });
  await page.goto(`${origin}/explore`);
  const targets = {};
  for (const slot of playground.slots) {
    const target = await page.evaluate(async (image) => {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(image.dataUrl));
      const imageHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
      return new Promise((resolve, reject) => {
        const frame = document.createElement("iframe");
        const nonce = crypto.randomUUID();
        const timeout = setTimeout(() => { frame.remove(); reject(new Error("Compiler timeout")); }, 180000);
        const message = (event) => {
          if (event.source !== frame.contentWindow || event.origin !== location.origin || event.data.nonce !== nonce) return;
          if (event.data.type === "COMPILER_READY") frame.contentWindow.postMessage({ type: "COMPILE", nonce, image, imageHash }, location.origin);
          if (["COMPILED", "ERROR"].includes(event.data.type)) {
            clearTimeout(timeout); window.removeEventListener("message", message); frame.remove();
            if (event.data.type === "ERROR") reject(new Error(event.data.message));
            else resolve(event.data.target);
          }
        };
        window.addEventListener("message", message);
        frame.src = `/ar/compiler?nonce=${nonce}`;
        frame.style.cssText = "position:fixed;left:-100px;width:1px;height:1px";
        document.body.appendChild(frame);
      });
    }, slot.image);
    targets[target.imageHash] = target;
    console.log(`Canvas ${slot.index + 1}: ${target.gzipBase64.length} bytes encoded target; ${slot.image.dataUrl.length + target.gzipBase64.length} bytes image + target`);
  }
  await writeFile(path.join(root, "data/scan-demo-targets.json"), JSON.stringify(targets, null, 2) + "\n");
} finally {
  await browser.close();
}
