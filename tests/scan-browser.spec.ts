import { test, expect } from "@playwright/test";
import type { ScanProduct } from "../src/lib/scan-types";
import type { Playground } from "../src/lib/playground-types";
import { prepareScanTarget } from "../src/lib/scan-validation";
import sharp from "sharp";

const origin = process.env.PLAYGROUND_TEST_URL ?? "http://127.0.0.1:3000";
const scanId = "p-a6f24743-80aa-4bdb-94df-53b9d9f572b7-1";
test.use({ viewport: { width: 390, height: 844 } });
test.setTimeout(150_000);

type TestWindow = Window & { scanRequests?: number; scanStreams?: MediaStream[]; scanBlank?: boolean };

test("real MindAR recognizes a camera photo, loses and reacquires it, and stops every track", async ({ page, request }, testInfo) => {
  const response = await request.get(`${origin}/api/scan/${scanId}`);
  expect(response.ok()).toBe(true);
  const { product } = await response.json() as { product: ScanProduct };
  expect(product.targetUrl).toBeTruthy();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") console.log(message.text()); });
  await page.addInitScript((photo) => {
    const root = window.top as TestWindow;
    if (window === window.top) { root.scanRequests = 0; root.scanStreams = []; }
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { configurable: true, value: async () => {
      root.scanRequests = (root.scanRequests ?? 0) + 1;
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext("2d")!;
      const image = new Image();
      image.src = photo;
      await image.decode();
      const draw = () => {
        ctx.fillStyle = "#7d7d7d";
        ctx.fillRect(0, 0, 640, 480);
        if (!(window as TestWindow).scanBlank) {
          const scale = Math.min(360 / image.naturalWidth, 380 / image.naturalHeight);
          const width = image.naturalWidth * scale;
          const height = image.naturalHeight * scale;
          ctx.drawImage(image, (640 - width) / 2, (480 - height) / 2, width, height);
        }
      };
      draw();
      const timer = window.setInterval(draw, 80);
      window.addEventListener("pagehide", () => clearInterval(timer), { once: true });
      const stream = canvas.captureStream(12);
      root.scanStreams?.push(stream);
      return stream;
    } });
  }, product.image.dataUrl);
  await page.goto(`${origin}/scan/${scanId}`);
  await expect(page.getByRole("button", { name: "Start Scanning", exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as TestWindow).scanRequests)).toBe(0);
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: "Start Scanning", exact: true }).click();
  const card = page.getByRole("complementary", { name: `Recognized product: ${product.title}` });
  await expect(card).toBeVisible({ timeout: 65_000 });
  expect(await page.evaluate(() => (window as TestWindow).scanRequests)).toBe(1);
  await expect(card.getByText("$64.00", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Buy", exact: true }).click();
  await expect(page.getByText("Checkout isn't enabled in this demo")).toBeVisible();
  await card.getByRole("button", { name: "Meet seller" }).click();
  const seller = page.getByRole("dialog", { name: "Meet the seller" });
  await expect(seller.getByText("Demo Seller", { exact: true })).toBeVisible();
  await expect(seller).not.toContainText("@demo.com");
  await seller.getByRole("button", { name: "Close seller details" }).click();
  await page.screenshot({ path: testInfo.outputPath("recognized-scan.png") });
  const engine = page.frames().find((frame) => frame.url().includes("/ar/camera"));
  expect(engine).toBeTruthy();
  const videoBounds = await engine!.locator("video").evaluate((video) => {
    const rect = video.getBoundingClientRect();
    return { ratio: rect.width / rect.height, centered: Math.abs(rect.x + rect.width / 2 - innerWidth / 2) < 2 };
  });
  expect(videoBounds.ratio).toBeCloseTo(640 / 480, 2);
  expect(videoBounds.centered).toBe(true);
  await engine!.evaluate(() => { (window as TestWindow).scanBlank = true; });
  await expect(card).toHaveCount(0, { timeout: 20_000 });
  await expect(page.getByText("Scanning... Point at the product photo and hold steady.")).toBeVisible();
  await engine!.evaluate(() => { (window as TestWindow).scanBlank = false; });
  await expect(card).toBeVisible({ timeout: 25_000 });
  await card.getByRole("button", { name: "Read story" }).click();
  await engine!.evaluate(() => { (window as TestWindow).scanBlank = true; });
  await expect(card.getByText("Artwork out of view. Camera still on.")).toBeVisible({ timeout: 20_000 });
  await expect(card.getByRole("button", { name: "Close story" })).toHaveAttribute("aria-expanded", "true");
  await expect(card).toContainText(product.story);
  await card.getByRole("button", { name: "Close story" }).click();
  await expect(card).toHaveCount(0, { timeout: 20_000 });
  await page.getByRole("button", { name: "Stop camera" }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (window as TestWindow).scanStreams?.every((stream) => stream.getTracks().every((track) => track.readyState === "ended")))).toBe(true);
  await expect(page.getByRole("button", { name: "Start Scanning", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("camera denial is recoverable and product detail generates a local QR", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { configurable: true, value: async () => { throw new DOMException("Permission denied", "NotAllowedError"); } });
  });
  await page.goto(`${origin}/scan/${scanId}`);
  await page.getByRole("button", { name: "Start Scanning", exact: true }).click();
  await expect(page.getByRole("button", { name: "Retry scanning" })).toBeVisible({ timeout: 50_000 });
  await expect(page.getByRole("alert").filter({ hasText: "permission was blocked" })).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("link", { name: "Exit to product" }).click();
  const qr = page.getByRole("img", { name: "QR code opening the scan page for The everyday carry" });
  await expect(qr).toBeVisible();
  const address = page.getByRole("link", { name: `${origin}/scan/${scanId}`, exact: true });
  await expect(address).toHaveAttribute("href", `${origin}/scan/${scanId}`);
  expect(await qr.evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
    let dark = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] < 128 && data[i + 3] > 0) dark++;
    return dark > 100;
  })).toBe(true);
});

test("seller publishing uses the real browser compiler, rejects blank photos, and submits a valid target", async ({ page, request }) => {
  const seedResponse = await request.get(`${origin}/api/playgrounds/a6f24743-80aa-4bdb-94df-53b9d9f572b7`);
  const { playground: seed } = await seedResponse.json() as { playground: Playground };
  const id = "b16ba50a-5b86-451c-a226-d38476514911";
  const blank = await sharp({ create: { width: 160, height: 160, channels: 3, background: "white" } }).jpeg().toBuffer();
  const draft: Playground = { ...seed, id, name: "AR publish verification", published: false, slots: [{ ...seed.slots[0], image: { dataUrl: `data:image/jpeg;base64,${blank.toString("base64")}`, width: 160, height: 160 } }, { index: 1 }, { index: 2 }] };
  let saves = 0;
  let targetSize = 0;
  await page.addInitScript(() => localStorage.setItem("metaverse_demo_session", JSON.stringify({ name: "Demo Seller", email: "seller@demo.com", role: "seller", status: "active", tier: null, trialStartDate: null, cardOnFile: false })));
  await page.route(`**/api/playgrounds/${id}*`, async (route) => {
    if (route.request().method() === "PUT") {
      saves++;
      const body = route.request().postDataJSON();
      const slot = body.slots[0];
      const target = prepareScanTarget(body.scanTargets[0], slot.image, { title: slot.title, story: slot.story, price: slot.price });
      targetSize = target.gzipBase64.length;
      Object.assign(draft, body);
    }
    await route.fulfill({ json: { playground: draft } });
  });
  await page.route(`**/api/scan/p-${id}-*`, (route) => route.fulfill({ status: 404, json: { error: "Draft product" } }));
  await page.goto(`${origin}/playground/${id}/edit`);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("This photo has too few visual details to track.", { exact: false })).toBeVisible({ timeout: 90_000 });
  expect(saves).toBe(0);
  expect(draft.published).toBe(false);
  await expect(page.locator("iframe")).toHaveCount(0);
  draft.slots[0] = seed.slots[0];
  await page.reload();
  await page.getByRole("button", { name: "Publish", exact: true }).evaluate((button) => {
    (button as HTMLButtonElement).click();
    (button as HTMLButtonElement).click();
  });
  await expect(page.getByRole("button", { name: "Unpublish", exact: true })).toBeVisible({ timeout: 90_000 });
  expect(saves).toBe(1);
  expect(targetSize).toBeGreaterThan(100);
  expect(targetSize + draft.slots[0].image!.dataUrl.length).toBeLessThan(300 * 1024);
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("legacy target preparation explains unsupported browsers before requesting a camera", async ({ page, request }) => {
  const { product } = await (await request.get(`${origin}/api/scan/${scanId}`)).json();
  await page.route(`**/api/scan/${scanId}`, (route) => route.fulfill({ json: { product: { ...product, targetUrl: null } } }));
  await page.addInitScript(() => {
    Object.defineProperty(window, "CompressionStream", { configurable: true, value: undefined });
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", { configurable: true, value: async () => { throw new Error("Camera should not be requested"); } });
  });
  await page.goto(`${origin}/scan/${scanId}`);
  await page.getByRole("button", { name: "Start Scanning", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Safari 16.4 or newer" })).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("desktop inspection and mobile reading never request the camera", async ({ page }) => {
  await page.addInitScript(() => {
    const view = window as TestWindow;
    view.scanRequests = 0;
    Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: {
      getUserMedia: () => {
        view.scanRequests = (view.scanRequests ?? 0) + 1;
        return Promise.reject(new Error("Unexpected camera request"));
      },
    } });
  });
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto(`${origin}/scan/${scanId}?start=1`);
  await expect(page.getByRole("region", { name: "Continue on your phone" })).toBeVisible();
  await page.getByRole("button", { name: "Enlarge artwork" }).click();
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(page.getByRole("button", { name: "Fit to screen" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: "Start Scanning" })).toBeVisible();
  await page.getByText("Read story without camera").click();
  await expect(page.locator("details[open] > p")).toBeVisible();
  expect(await page.evaluate(() => (window as TestWindow).scanRequests)).toBe(0);
  await expect(page.locator("iframe")).toHaveCount(0);
});
