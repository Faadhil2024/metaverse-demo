import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { clampPosition, fitImage, withinInspectionRange } from "../src/lib/playground-geometry";
import { scanImageHash } from "../src/lib/scan-validation";
import { playgroundScanId } from "../src/lib/scan-types";
import type { CompiledScanTarget } from "../src/lib/scan-types";
import seedTargets from "../data/scan-demo-targets.json";

void test("playground geometry preserves aspect ratio, native size, bounds and hysteresis", () => {
  assert.deepEqual(fitImage(80, 40), { width: 0.2, height: 0.1 });
  assert.deepEqual(fitImage(1600, 800), { width: 2.4, height: 1.2 });
  assert.deepEqual(fitImage(800, 1600), { width: 0.8, height: 1.6 });
  assert.deepEqual(clampPosition(100, -100), { x: 5.7, z: -2 });
  assert.equal(withinInspectionRange(3, false), true);
  assert.equal(withinInspectionRange(3.3, false), false);
  assert.equal(withinInspectionRange(3.3, true), true);
  assert.equal(withinInspectionRange(3.61, true), false);
});

void test("playground persistence and API validation in isolated local storage", async (t) => {
  const originalCwd = process.cwd();
  const directory = await mkdtemp(path.join(tmpdir(), "playground-test-"));
  const originalEnv = { VERCEL: process.env.VERCEL, UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN };
  delete process.env.VERCEL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  process.chdir(directory);
  try {
    const { createPlayground, getPlayground, listPlaygrounds, updatePlayground } = await import("../src/lib/playgrounds");
    const { readRecord, writeCollection } = await import("../src/lib/store");
    const { validateSlots, readPlaygroundBody } = await import("../src/lib/playground-validation");
    const { MAX_IMAGE_BYTES } = await import("../src/lib/playground-types");
    const seed = (await listPlaygrounds())[0];
    const scanTargets = Object.fromEntries(seed.slots.map((slot) => {
      const target = (seedTargets as Record<string, CompiledScanTarget>)[scanImageHash(slot.image!.dataUrl)];
      assert.ok(target, `Missing compiled fixture for seed slot ${slot.index}`);
      return [String(slot.index), target];
    }));
    const ownerEmail = "seller@demo.com";
    const draft = await createPlayground({ ownerEmail, name: "Test hall", tagline: "Three products" });
    await t.test("seed is public with three valid images; fresh creation is exactly three blank slots", async () => {
      assert.equal(seed.ownerEmail, ownerEmail);
      assert.equal(seed.published, true);
      assert.equal((await validateSlots(seed.slots)).length, 3);
      assert.deepEqual(draft.slots, [{ index: 0 }, { index: 1 }, { index: 2 }]);
      assert.equal(draft.published, false);
    });
    await t.test("draft visibility and seller enforcement", async () => {
      assert.equal((await listPlaygrounds()).some((p) => p.id === draft.id), false);
      assert.equal((await listPlaygrounds({ ownerEmail })).some((p) => p.id === draft.id), true);
      await assert.rejects(getPlayground(draft.id), /not found/);
      await assert.rejects(createPlayground({ ownerEmail: "buyer@demo.com", name: "Denied" }), /entrepreneur/);
      await assert.rejects(createPlayground({ ownerEmail: "unknown@example.test", name: "Denied" }), /entrepreneur/);
      assert.equal((await getPlayground(draft.id, ownerEmail)).name, "Test hall");
      await assert.rejects(updatePlayground(draft.id, { ownerEmail, published: true }), /at least one/);
      await writeCollection("accounts", [{ name: "Other seller", email: "other@example.test", role: "seller", status: "active" }, { name: "Demo Seller", email: ownerEmail, role: "seller", status: "active" }]);
      await assert.rejects(updatePlayground(draft.id, { ownerEmail: "other@example.test", name: "Denied" }), /Only the playground owner/);
      await assert.rejects(getPlayground(draft.id, "other@example.test"), /not found/);
    });
    await t.test("publishing, descending discovery, separate image keys, clearing and unpublishing", async () => {
      const updated = await updatePlayground(draft.id, { ownerEmail, slots: [seed.slots[0], { index: 1 }, { index: 2 }], published: true, scanTargets: { 0: scanTargets[0] } });
      assert.equal(updated.published, true);
      assert.equal((await listPlaygrounds({ limit: 1 }))[0].id, draft.id);
      const metadata = await readRecord("playgrounds");
      assert.equal(JSON.stringify(metadata).includes("data:image"), false);
      assert.equal(JSON.stringify(metadata).includes("gzipBase64"), false);
      assert.ok(await readRecord(`playground:${draft.id}:slot:0`));
      assert.deepEqual(await readRecord(`scan:${playgroundScanId(draft.id, 0)}:target`), scanTargets[0]);
      const cleared = await updatePlayground(draft.id, { ownerEmail, slots: [{ index: 0 }, { index: 1 }, { index: 2 }] });
      assert.equal(cleared.published, false);
      assert.equal(await readRecord(`playground:${draft.id}:slot:0`), null);
      assert.equal(await readRecord(`scan:${playgroundScanId(draft.id, 0)}:target`), null);
      await assert.rejects(listPlaygrounds({ limit: -1 }), /positive integer/);
    });
    await t.test("HTTP handlers return creation, privacy, ownership and validation statuses", async () => {
      const collectionRoute = await import("../src/app/api/playgrounds/route");
      const itemRoute = await import("../src/app/api/playgrounds/[id]/route");
      const request = (body: unknown, method = "POST") => new Request("http://localhost/api/playgrounds", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const created = await collectionRoute.POST(request({ ownerEmail, name: "HTTP hall" }));
      assert.equal(created.status, 201);
      const { playground } = await created.json();
      const context = { params: Promise.resolve({ id: playground.id }) };
      assert.equal((await itemRoute.GET(new Request("http://localhost/api/playgrounds/test"), context)).status, 404);
      assert.equal((await itemRoute.PUT(request({ ownerEmail: "other@example.test", published: true }, "PUT"), context)).status, 403);
      assert.equal((await itemRoute.PUT(request({ ownerEmail, published: true }, "PUT"), context)).status, 400);
      assert.equal((await itemRoute.PUT(request({ ownerEmail, slots: seed.slots, published: true, scanTargets }, "PUT"), context)).status, 200);
      assert.equal((await itemRoute.GET(new Request("http://localhost/api/playgrounds/test"), context)).status, 200);
      const listing = await collectionRoute.GET(new Request("http://localhost/api/playgrounds?limit=1"));
      assert.equal(listing.headers.get("Cache-Control"), "no-store");
      assert.equal((await listing.json()).playgrounds.length, 1);
      assert.equal((await collectionRoute.GET(new Request("http://localhost/api/playgrounds?limit=0"))).status, 400);
    });
    await t.test("server rejects oversized, forged, malformed and incomplete slot content", async () => {
      const slot = seed.slots[0];
      const attempt = (first: unknown) => validateSlots([first, { index: 1 }, { index: 2 }]);
      await assert.rejects(attempt({ ...slot, title: "a".repeat(61) }), /60/);
      await assert.rejects(attempt({ ...slot, story: "a".repeat(501) }), /500/);
      await assert.rejects(attempt({ ...slot, price: "-1" }), /nonnegative/);
      await assert.rejects(attempt({ ...slot, image: { ...slot.image, width: 1599 } }), /dimensions/);
      await assert.rejects(attempt({ ...slot, image: { ...slot.image, dataUrl: "data:image/webp;base64," + "A".repeat(MAX_IMAGE_BYTES) } }), /300 KB/);
      await assert.rejects(attempt({ ...slot, image: { ...slot.image, dataUrl: "data:image/webp;base64,YWJj" } }), /invalid/);
      await assert.rejects(attempt({ index: 0, title: "Incomplete" }), /required|text/);
      await assert.rejects(validateSlots([{ index: 0 }, { index: 1 }]), /exactly three/);
      await assert.rejects(validateSlots([{ index: 0 }, { index: 1 }, { index: 1 }]), /indices/);
      await assert.rejects(readPlaygroundBody(new Request("http://localhost/api/playgrounds", { method: "POST", body: "{" })), /Invalid JSON/);
      await assert.rejects(readPlaygroundBody(new Request("http://localhost/api/playgrounds", { method: "POST", body: "a".repeat(MAX_IMAGE_BYTES * 7) })), /too large/);
    });
    await t.test("expand without changing existing QR targets or losing displays to stale saves", async () => {
      const hall = await createPlayground({ ownerEmail, name: "Expanded hall" });
      await updatePlayground(hall.id, { ownerEmail, slots: seed.slots, published: true, scanTargets });
      const extra = seed.slots.map((slot) => ({ ...slot, index: slot.index + 3 }));
      await updatePlayground(hall.id, {
        ownerEmail, slots: [...seed.slots, ...extra],
        scanTargets: { 3: scanTargets[0], 4: scanTargets[1], 5: scanTargets[2] },
      });
      const live = await getPlayground(hall.id);
      assert.equal(live.slots.length, 6);
      assert.equal(live.slots[5].title, seed.slots[2].title);
      for (const index of [0, 5]) {
        assert.deepEqual(await readRecord(`scan:${playgroundScanId(hall.id, index)}:target`), scanTargets[index % 3]);
      }
      await assert.rejects(updatePlayground(hall.id, { ownerEmail, slots: seed.slots }), /Reload/);
      await assert.rejects(validateSlots([...live.slots, { index: 6 }]), /exactly/);
    });
    await t.test("canceled sellers keep read-only access but cannot mutate", async () => {
      await writeCollection("accounts", [{ name: "Demo Seller", email: ownerEmail, role: "seller", status: "canceled" }]);
      assert.ok((await listPlaygrounds({ ownerEmail })).some((item) => item.id === draft.id));
      assert.equal((await getPlayground(draft.id, ownerEmail)).id, draft.id);
      await assert.rejects(createPlayground({ ownerEmail, name: "Denied" }), /read-only/);
      await assert.rejects(updatePlayground(draft.id, { ownerEmail, name: "Denied" }), /read-only/);
    });
  } finally {
    process.chdir(originalCwd);
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await rm(directory, { recursive: true, force: true });
  }
});
