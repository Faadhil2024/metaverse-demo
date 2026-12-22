import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";
import scanDemoTargets from "../data/scan-demo-targets.json";
import type { Playground } from "../src/lib/playground-types";

const origin = process.env.PLAYGROUND_TEST_URL ?? "http://127.0.0.1:3000";
const demoId = "a6f24743-80aa-4bdb-94df-53b9d9f572b7";
test.use({ viewport: { width: 1280, height: 900 }, contextOptions: { reducedMotion: "reduce" } });
test.setTimeout(120_000);

async function inspectCenter(page: Page) {
  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("Hall canvas is missing");
  for (const fraction of [0.32, 0.27, 0.38, 0.22, 0.42, 0.17]) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * fraction);
    await page.waitForTimeout(120);
    if (await page.locator("[data-playground-info]").isVisible()) return;
  }
  await expect(page.locator("[data-playground-info]")).toBeVisible();
}

test("seeded customer hall renders, walks, inspects, buys only a toast, and hides when far", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${origin}/explore`);

await expect(
  page.getByRole("heading", { name: "Explore exhibitions" })
).toBeVisible();

await page.locator(`a[href='/playground/${demoId}']`).click();

await page.getByRole("button", {
  name: "Free walk",
}).click();
  await expect(page.locator("canvas")).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1800);
  await expect(page.locator("[data-playground-info]")).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("hall-overview.png") });
  await page.keyboard.down("w");
  await page.waitForTimeout(4000);
  await page.keyboard.up("w");
  await inspectCenter(page);
  const panel = page.locator("[data-playground-info]");
  await expect(panel.getByRole("heading")).toHaveText("The everyday carry");
  await expect(panel.getByRole("link", { name: "Scan The everyday carry in AR" })).toHaveAttribute("href", `/scan/p-${demoId}-1`);
  await panel.getByRole("button", { name: "Buy", exact: true }).click();
  await expect(page.getByText("Checkout isn't enabled in this demo")).toBeVisible();
  const fit = await panel.evaluate((element) => {
    const story = element.querySelector("p.overflow-hidden") as HTMLElement;
    return { panelHeight: element.clientHeight, screenHeight: innerHeight, fits: story.scrollHeight <= story.clientHeight + 1, font: parseFloat(getComputedStyle(story).fontSize) };
  });
  expect(fit.fits).toBe(true);
  expect(fit.font).toBeGreaterThanOrEqual(12);
  expect(fit.panelHeight).toBeLessThanOrEqual(fit.screenHeight * 0.6);
  await page.screenshot({ path: testInfo.outputPath("customer-hall.png") });
  await page.keyboard.down("ArrowDown");
  await page.waitForTimeout(1900);
  await page.keyboard.up("ArrowDown");
  await expect(panel).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("seller UI with mocked API/AI/compiler creates three slots, uploads large and small images, enhances, previews, saves and publishes", async ({ page }, testInfo) => {
  const fakeId = "261d2857-dc57-4c07-9d44-d8aecbbab3e5";
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  let playground: Playground | null = null;
  await page.route("**/ar/compiler?nonce=*", (route) => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html><body><script>
      const nonce = new URLSearchParams(location.search).get("nonce");
      window.addEventListener("message", (event) => {
        if (event.origin !== location.origin || event.source !== parent || event.data?.nonce !== nonce || event.data.type !== "COMPILE") return;
        const { image, imageHash } = event.data;
        parent.postMessage({
          type: "COMPILED",
          nonce,
          target: {
            gzipBase64: ${JSON.stringify(Object.values(scanDemoTargets)[0].gzipBase64)},
            imageHash,
            width: image.width,
            height: image.height,
          },
        }, location.origin);
      });
      parent.postMessage({ type: "COMPILER_READY", nonce }, location.origin);
    </script></body></html>`,
  }));
  await page.route(new RegExp(`/api/scan/p-${fakeId}-[012](?:\\?.*)?$`), (route) => route.fulfill({ status: 404, json: { error: "Product not found" } }));
  await page.addInitScript(() => localStorage.setItem("metaverse_demo_session", JSON.stringify({ name: "Demo Seller", email: "seller@demo.com", role: "seller", tier: null, trialStartDate: null, cardOnFile: false, status: "active" })));
  await page.route("**/api/playgrounds**", async (route) => {
    const request = route.request();
    if (request.method() === "POST") {
      const body = request.postDataJSON();
      playground = { id: fakeId, ownerEmail: body.ownerEmail, ownerName: "Demo Seller", name: body.name, tagline: body.tagline, published: false, createdAt: new Date().toISOString(), slots: [{ index: 0 }, { index: 1 }, { index: 2 }] };
      await route.fulfill({ json: { playground }, status: 201 });
    } else if (request.method() === "PUT") {
      const body = request.postDataJSON();
      playground = { ...playground!, ...body };
      await route.fulfill({ json: { playground } });
    } else await route.fulfill({ json: /\/api\/playgrounds\//.test(request.url()) ? { playground } : { playgrounds: playground ? [playground] : [] } });
  });
  await page.route("**/api/enhance-story", (route) => route.fulfill({ json: { enhanced: "A considered piece for everyday living. ".repeat(20) } }));
  await page.goto(`${origin}/dashboard`);
  await page.getByRole("button", { name: "Create exhibition" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Browser test gallery");
  await page.getByLabel("Tagline (optional)").fill("A three-canvas collection");
  await page.getByRole("button", { name: "Create & open editor" }).click();
  await expect(page.locator("canvas")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Coming soon", { exact: true })).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Publish", exact: true })).toBeDisabled();
  await page.keyboard.down("w");
  await page.waitForTimeout(4000);
  await page.keyboard.up("w");
  await page.keyboard.press("e");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Display 2", { exact: true })).toBeVisible();
  await dialog.getByLabel("Title", { exact: false }).focus();
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(1500);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.keyboard.press("e");
  await expect(dialog.getByText("Display 2", { exact: true })).toBeVisible();
  const large = await sharp({ create: { width: 5000, height: 2500, channels: 3, background: "#ab6545" } }).png().toBuffer();
  await dialog.getByLabel("Product image", { exact: true }).setInputFiles({ name: "large.png", mimeType: "image/png", buffer: large });
  await expect(dialog.getByAltText("Product preview")).toBeVisible();
  await dialog.getByLabel("Title", { exact: false }).fill("A large landscape");
  await dialog.getByLabel("Price (USD)").fill("44.50");
  await dialog.getByLabel("Your story").fill("A handmade object with a long and thoughtful story.");
  await dialog.getByRole("button", { name: "Enhance story with AI" }).click();
  await expect(dialog.getByText("500/500")).toBeVisible();
  await dialog.getByRole("button", { name: "Save display" }).click();
  await expect(dialog).toHaveCount(0);
  const saved = playground as unknown as Playground;
  expect(saved.slots[1].image?.width).toBe(1600);
  expect(saved.slots[1].image?.height).toBe(800);
  expect(saved.slots[1].image?.dataUrl.length).toBeLessThanOrEqual(300 * 1024);
  expect(saved.slots[1].story?.length).toBe(500);
  await page.getByRole("button", { name: "Display 1: Empty" }).click();
  const small = await sharp({ create: { width: 80, height: 40, channels: 3, background: "#729276" } }).png().toBuffer();
  await dialog.getByLabel("Product image", { exact: true }).setInputFiles({ name: "small.png", mimeType: "image/png", buffer: small });
  await expect(dialog.getByAltText("Product preview")).toBeVisible();
  await dialog.getByLabel("Title", { exact: false }).fill("A tiny original");
  await dialog.getByLabel("Price (USD)").fill("10");
  await dialog.getByLabel("Your story").fill("Small and perfectly formed.");
  await dialog.getByRole("button", { name: "Save display" }).click();
  await expect(dialog).toHaveCount(0);
  expect((playground as unknown as Playground).slots[0].image?.width).toBe(80);
  expect((playground as unknown as Playground).slots[0].image?.height).toBe(40);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByRole("button", { name: "Unpublish", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "View live" }).click();
  await page.getByRole("button", {
  name: "Free walk",
}).click();
  await expect(page.locator("canvas")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("A large landscape", { exact: true })).toBeVisible({ timeout: 30_000 });
  await page.locator("canvas").click({ position: { x: 20, y: 20 } });
  await page.waitForTimeout(500);
  for (let attempt = 0; attempt < 16; attempt++) {
    await page.keyboard.down("ArrowUp");
    await page.waitForTimeout(500);
    await page.keyboard.up("ArrowUp");
    const bounds = await page.locator("canvas").boundingBox();
    if (bounds) await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height * 0.32);
    if (await page.locator("[data-playground-info]").isVisible()) break;
  }
  await inspectCenter(page);
  await page.setViewportSize({ width: 390, height: 700 });
  await inspectCenter(page);
  const panel = page.locator("[data-playground-info]");
  expect(await panel.evaluate((element) => {
    const story = element.querySelector("p.overflow-hidden") as HTMLElement;
    return story.scrollHeight <= story.clientHeight + 1 && element.scrollHeight <= element.clientHeight + 1;
  })).toBe(true);
  await expect(panel.getByRole("link", { name: "Scan A large landscape in AR" })).toHaveAttribute("href", `/scan/p-${fakeId}-1`);
  await page.screenshot({ path: testInfo.outputPath("mobile-long-story.png") });
  expect(errors).toEqual([]);
});

test("touch controls walk and a tap inspects a nearby canvas without mouse movement", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 740 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  try {
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`${origin}/playground/${demoId}`);
    await page.getByRole("button", {
  name: "Free walk",
}).click();
    await expect(page.locator("canvas")).toBeVisible({ timeout: 30_000 });
    await page.waitForTimeout(1200);
    const button = await page.getByRole("button", { name: "Walk forward" }).boundingBox();
    if (!button) throw new Error("Touch controls are missing");
    const session = await context.newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: button.x + button.width / 2, y: button.y + button.height / 2 }] });
    await page.waitForTimeout(4000);
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    const canvas = await page.locator("canvas").boundingBox();
    if (!canvas) throw new Error("Canvas is missing");
    await page.touchscreen.tap(canvas.x + canvas.width / 2, canvas.y + canvas.height * 0.32);
    await expect(page.locator("[data-playground-info]")).toBeVisible();
    await expect(page.locator("[data-playground-info]").getByRole("heading")).toHaveText("The everyday carry");
    await expect(page.locator("[data-playground-info]").getByRole("link", { name: "Scan The everyday carry in AR" })).toHaveAttribute("href", `/scan/p-${demoId}-1`);
    expect(errors).toEqual([]);
    } finally {
    await context.close();
  }
});

test("curved gallery navigates artworks and preserves AR access", async ({
  page,
}) => {
  const errors: string[] = [];

  page.on("pageerror", (error) => {
    errors.push(error.message);
  });

  await page.goto(`${origin}/playground/${demoId}`);

  await expect(page.locator("canvas")).toBeVisible({
    timeout: 30_000,
  });

  await expect(
    page.getByRole("heading", {
      name: "Earthen vessel",
    })
  ).toBeVisible();

  await expect(
    page.getByRole("button", {
      name: "Previous artwork",
    })
  ).toBeDisabled();

  await expect(
    page.getByRole("link", {
      name: "Explore artwork",
    })
  ).toHaveAttribute(
    "href",
    `/playground/${demoId}/product/0`
  );

  await page.getByRole("button", {
    name: "Next artwork",
  }).click();

  await expect(
    page.getByRole("heading", {
      name: "The everyday carry",
    })
  ).toBeVisible();

  await expect(
    page.getByRole("link", {
      name: "Experience in AR",
    })
  ).toHaveAttribute(
    "href",
    `/scan/p-${demoId}-1`
  );

  await page.getByRole("button", {
    name: "Next artwork",
  }).click();

  await expect(
    page.getByRole("heading", {
      name: "Evening glow",
    })
  ).toBeVisible();

  await expect(
    page.getByRole("button", {
      name: "Next artwork",
    })
  ).toBeDisabled();

  await page.getByRole("region", {
    name: "Interactive exhibition gallery",
  }).press("ArrowLeft");

  await expect(
    page.getByRole("heading", {
      name: "The everyday carry",
    })
  ).toBeVisible();

  await page.getByRole("button", {
    name: "Free walk",
  }).click();

  await expect(
    page.getByRole("button", {
      name: "Gallery view",
    })
  ).toBeVisible();

  await page.getByRole("button", {
    name: "Gallery view",
  }).click();

  await expect(
    page.getByRole("heading", {
      name: "Earthen vessel",
    })
  ).toBeVisible();

  expect(errors).toEqual([]);
});

