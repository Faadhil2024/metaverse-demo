import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { decode, encode } from "@msgpack/msgpack";
import { MAX_SCAN_ITEM_BYTES, MAX_SCAN_TARGET_RAW_BYTES, SCAN_METADATA_RESERVE_BYTES, parseScanId, playgroundScanId, showcaseScanId } from "../src/lib/scan-types";
import type { CompiledScanTarget } from "../src/lib/scan-types";
import { decodeScanTarget, prepareScanTarget, readScanBody, scanImageHash } from "../src/lib/scan-validation";
import seedTargets from "../data/scan-demo-targets.json";

const id = "a6f24743-80aa-4bdb-94df-53b9d9f572b7";
const image = { dataUrl: "data:image/webp;base64,YWJj", width: 480, height: 600 };
const target = { gzipBase64: "", imageHash: scanImageHash(image.dataUrl), width: image.width, height: image.height };
const hasStatus = (status: number) => (error: unknown) => Boolean(error && typeof error === "object" && "status" in error && error.status === status);
const fixtureFor = (dataUrl: string): CompiledScanTarget => {
  const fixture = (seedTargets as Record<string, CompiledScanTarget>)[scanImageHash(dataUrl)];
  assert.ok(fixture, "Missing real compiled photo fixture");
  return fixture;
};
const rawFixture = (fixture: CompiledScanTarget) => gunzipSync(Buffer.from(fixture.gzipBase64, "base64"));

type MindFixture = {
  v: number;
  dataList: Array<{
    matchingData: Array<{ maximaPoints: unknown[]; minimaPoints: unknown[]; maximaPointsCluster: unknown; minimaPointsCluster: unknown }>;
    trackingData: Array<{ points: unknown[] }>;
  }>;
};

void test("scan IDs are strict and client-safe", () => {
  assert.deepEqual(parseScanId(playgroundScanId(id, 2)), { kind: "playground", id, index: 2 });
  assert.deepEqual(parseScanId(showcaseScanId(id)), { kind: "showcase", id });
  for (let index = 0; index < 6; index++) {
    assert.deepEqual(parseScanId(playgroundScanId(id, index)), { kind: "playground", id, index });
  }
  for (const value of [`p-${id}-6`, `p-${id}-00`, `p-${id}-0/target`, `s-${id}/../accounts`, "s-nope", `s-${id}\n`]) assert.equal(parseScanId(value), null);
  assert.throws(() => playgroundScanId(id, -1));
  assert.notEqual(scanImageHash(image.dataUrl), scanImageHash(image.dataUrl + " "));
});

void test("target validation rejects wrong binding, malformed encodings and target schemas", () => {
  assert.throws(() => prepareScanTarget({ ...target, imageHash: "a".repeat(64) }, image), hasStatus(400));
  assert.throws(() => prepareScanTarget({ ...target, width: 481 }, image), hasStatus(400));
  assert.throws(() => prepareScanTarget({ ...target, gzipBase64: "%%%" }, image), hasStatus(400));
  assert.throws(() => prepareScanTarget({ ...target, gzipBase64: Buffer.from("not gzip").toString("base64") }, image), hasStatus(400));
  assert.throws(() => prepareScanTarget({ ...target, gzipBase64: gzipSync(Buffer.from([0xc1])).toString("base64") }, image), hasStatus(400));
  for (const payload of [{ v: 1, dataList: [] }, { v: 2, dataList: [] }, { v: 2, dataList: [{}, {}] }, { v: 2, dataList: [{ targetImage: image, matchingData: [], trackingData: [] }] }]) {
    assert.throws(() => prepareScanTarget({ ...target, gzipBase64: gzipSync(encode(payload)).toString("base64") }, image), hasStatus(400));
  }
});

void test("real compiler fixtures validate and feature-poor targets are rejected", () => {
  for (const fixture of Object.values(seedTargets)) {
    assert.deepEqual(Buffer.from(decodeScanTarget(fixture)), rawFixture(fixture));
  }
  const fixture = Object.values(seedTargets)[0];
  for (const count of [0, 9]) {
    const mind = decode(rawFixture(fixture)) as MindFixture;
    const data = mind.dataList[0];
    const points = data.matchingData.flatMap((frame) => [...frame.maximaPoints, ...frame.minimaPoints]);
    assert.ok(points.length >= 10);
    for (const [index, frame] of data.matchingData.entries()) {
      frame.maximaPoints = index === 0 ? points.slice(0, count) : [];
      frame.minimaPoints = [];
      frame.maximaPointsCluster = { rootNode: { centerPointIndex: null, leaf: true, pointIndexes: frame.maximaPoints.map((_, pointIndex) => pointIndex) } };
      frame.minimaPointsCluster = { rootNode: { centerPointIndex: null, leaf: true, pointIndexes: [] } };
    }
    assert.throws(() => decodeScanTarget({ ...fixture, gzipBase64: gzipSync(encode(mind)).toString("base64") }), /at least 10 matching features/);
  }
  for (const count of [0, 3]) {
    const mind = decode(rawFixture(fixture)) as MindFixture;
    const frames = mind.dataList[0].trackingData;
    const points = frames.flatMap((frame) => frame.points);
    assert.ok(points.length >= 4);
    for (const [index, frame] of frames.entries()) frame.points = index === 0 ? points.slice(0, count) : [];
    assert.throws(() => decodeScanTarget({ ...fixture, gzipBase64: gzipSync(encode(mind)).toString("base64") }), /4 tracking features/);
  }
});

void test("combined encoded budget counts UTF8 metadata and enforces the exact boundary", async () => {
  const { createSeedPlayground } = await import("../src/lib/playground-seed");
  const seed = await createSeedPlayground();
  const photo = seed.slots[0].image!;
  const fixture = fixtureFor(photo.dataUrl);
  const overhead = Buffer.byteLength(photo.dataUrl, "utf8") + Buffer.byteLength(fixture.gzipBase64, "utf8") + SCAN_METADATA_RESERVE_BYTES;
  const padding = MAX_SCAN_ITEM_BYTES - overhead - Buffer.byteLength(JSON.stringify({ padding: "" }), "utf8");
  assert.ok(padding > 0);
  assert.deepEqual(prepareScanTarget(fixture, photo, { padding: "x".repeat(padding) }), fixture);
  assert.throws(() => prepareScanTarget(fixture, photo, { padding: "x".repeat(padding + 1) }), hasStatus(413));
  assert.throws(() => prepareScanTarget(fixture, photo, { padding: "x".repeat(padding - 1) + "€" }), hasStatus(413));
  assert.throws(() => prepareScanTarget({ ...fixture, gzipBase64: "A".repeat(MAX_SCAN_ITEM_BYTES) }, photo), hasStatus(413));
  assert.throws(() => prepareScanTarget(fixture, { ...photo, dataUrl: "a".repeat(MAX_SCAN_ITEM_BYTES) }), hasStatus(413));
  const bomb = gzipSync(Buffer.alloc(MAX_SCAN_TARGET_RAW_BYTES + 1)).toString("base64");
  assert.throws(() => decodeScanTarget({ ...fixture, gzipBase64: bomb }), hasStatus(413));
});

void test("scan request body enforces actual streamed bytes and malformed JSON", async () => {
  const request = (body: string) => new Request("http://localhost/api/scan/test/target", { method: "PUT", body });
  await assert.rejects(readScanBody(request("{")), hasStatus(400));
  await assert.rejects(readScanBody(request("[]")), hasStatus(400));
  await assert.rejects(readScanBody(request("a".repeat(MAX_SCAN_ITEM_BYTES + 32 * 1024 + 1))), hasStatus(413));
});

void test("scan real-target persistence, publication, privacy and repair in isolated storage", async (t) => {
  const originalCwd = process.cwd();
  const directory = await mkdtemp(path.join(tmpdir(), "scan-test-"));
  const originalEnv = { VERCEL: process.env.VERCEL, UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN };
  delete process.env.VERCEL;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  process.chdir(directory);
  try {
    const { createPlayground, getPlayground, listPlaygrounds, updatePlayground } = await import("../src/lib/playgrounds");
    const { getScanProduct, getScanTarget, repairScanTarget } = await import("../src/lib/scans");
    const { getStoredScanTarget } = await import("../src/lib/scan-target-store");
    const { readRecord, writeCollection, writeRecord } = await import("../src/lib/store");
    const itemRoute = await import("../src/app/api/scan/[id]/route");
    const targetRoute = await import("../src/app/api/scan/[id]/target/route");
    const showcaseRoute = await import("../src/app/api/showcases/route");
    const seed = (await listPlaygrounds())[0];
    const ownerEmail = "seller@demo.com";
    const contextFor = (scanId: string) => ({ params: Promise.resolve({ id: scanId }) });
    const request = new Request("http://localhost/api/scan/test");
    const jsonRequest = (body: unknown, method = "POST") => new Request("http://localhost/api/scan/test", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const fixtures = seed.slots.map((slot) => fixtureFor(slot.image!.dataUrl));
    const scanId = playgroundScanId(seed.id, 0);
    await writeCollection("accounts", [{ email: ownerEmail, name: "Demo Seller", role: "seller", status: "active", cardOnFile: true, createdAt: "2026-01-01T00:00:00.000Z", password: "never-public" }]);
    await t.test("only the three demo IDs lazily persist their validated prefab targets", async () => {
      assert.equal(await getStoredScanTarget(scanId, { ...seed.slots[0].image!, width: 481 }), null);
      assert.equal(await getStoredScanTarget(scanId, { ...seed.slots[0].image!, dataUrl: "unmatched-photo" }), null);
      assert.equal(await getStoredScanTarget(scanId, seed.slots[0].image!, { padding: "x".repeat(MAX_SCAN_ITEM_BYTES) }), null);
      assert.equal(await readRecord(`scan:${scanId}:target`), null);
      for (const slot of seed.slots) {
        const slotScanId = playgroundScanId(seed.id, slot.index);
        assert.equal(await readRecord(`scan:${slotScanId}:target`), null);
        const response = await itemRoute.GET(request, contextFor(slotScanId));
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("Cache-Control"), "no-store");
        const { product } = await response.json();
        assert.equal(product.id, slotScanId);
        assert.equal(product.normalHref, `/playground/${seed.id}/product/${slot.index}`);
        assert.equal(product.targetUrl, `/api/scan/${slotScanId}/target`);
        assert.deepEqual(product.seller, { name: seed.ownerName, joinedAt: "2026-01-01T00:00:00.000Z" });
        assert.equal(JSON.stringify(product).includes(ownerEmail), false);
        assert.equal(JSON.stringify(product).includes("never-public"), false);
        assert.deepEqual(await readRecord(`scan:${slotScanId}:target`), fixtures[slot.index]);
        const raw = await targetRoute.GET(request, contextFor(slotScanId));
        assert.equal(raw.status, 200);
        assert.equal(raw.headers.get("Content-Type"), "application/octet-stream");
        assert.equal(raw.headers.get("Cache-Control"), "no-store");
        assert.deepEqual(Buffer.from(await raw.arrayBuffer()), rawFixture(fixtures[slot.index]));
      }
      assert.equal(JSON.stringify(await readRecord("playgrounds")).includes("gzipBase64"), false);
    });
    const draft = await createPlayground({ ownerEmail, name: "Scan draft" });
    const draftScanId = playgroundScanId(draft.id, 0);
    await updatePlayground(draft.id, { ownerEmail, slots: [seed.slots[0], { index: 1 }, { index: 2 }] });
    await t.test("new IDs never auto-use prefab targets and reject publication before writes", async () => {
      assert.equal(await getStoredScanTarget(draftScanId, seed.slots[0].image!), null);
      assert.equal(await getStoredScanTarget(showcaseScanId(seed.id), seed.slots[0].image!), null);
      await assert.rejects(getScanProduct(draftScanId), hasStatus(404));
      await assert.rejects(getScanProduct("invalid"), hasStatus(404));
      await assert.rejects(updatePlayground(draft.id, { ownerEmail, published: true }), hasStatus(400));
      await assert.rejects(updatePlayground(draft.id, { ownerEmail, published: true, scanTargets: { 0: target } }), hasStatus(400));
      await assert.rejects(updatePlayground(draft.id, { ownerEmail, slots: seed.slots, published: true, scanTargets: { 0: fixtures[0], 1: fixtures[0], 2: fixtures[2] } }), hasStatus(400));
      assert.deepEqual((await getPlayground(draft.id, ownerEmail)).slots[1], { index: 1 });
      assert.equal((await getPlayground(draft.id, ownerEmail)).published, false);
      assert.equal(await readRecord(`scan:${draftScanId}:target`), null);
    });
    await t.test("supplied real targets publish successfully and produce byte-exact target routes", async () => {
      const published = await updatePlayground(draft.id, { ownerEmail, published: true, scanTargets: { 0: fixtures[0] } });
      assert.equal(published.published, true);
      assert.equal((await getScanProduct(draftScanId)).targetUrl, `/api/scan/${draftScanId}/target`);
      assert.deepEqual(await readRecord(`scan:${draftScanId}:target`), fixtures[0]);
      const response = await targetRoute.GET(request, contextFor(draftScanId));
      assert.equal(response.status, 200);
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), rawFixture(fixtures[0]));
    });
    await t.test("changed photos need a new target and stale targets never appear publicly", async () => {
      const changedSlots = [{ ...seed.slots[0], image: seed.slots[1].image }, { index: 1 }, { index: 2 }];
      await assert.rejects(updatePlayground(draft.id, { ownerEmail, slots: changedSlots }), hasStatus(400));
      assert.deepEqual((await getPlayground(draft.id)).slots[0].image, seed.slots[0].image);
      await writeRecord(`playground:${draft.id}:slot:0`, seed.slots[1].image);
      assert.equal((await getScanProduct(draftScanId)).targetUrl, null);
      assert.equal((await targetRoute.GET(request, contextFor(draftScanId))).status, 404);
      await updatePlayground(draft.id, { ownerEmail, scanTargets: { 0: fixtures[1] } });
      assert.deepEqual(Buffer.from(await getScanTarget(draftScanId)), rawFixture(fixtures[1]));
      await updatePlayground(draft.id, { ownerEmail, name: "Metadata edit reuses valid target" });
    });
    await t.test("unpublishing hides both endpoints; republishing reuses the valid target", async () => {
      await updatePlayground(draft.id, { ownerEmail, published: false });
      assert.equal((await itemRoute.GET(request, contextFor(draftScanId))).status, 404);
      const hidden = await targetRoute.GET(request, contextFor(draftScanId));
      assert.equal(hidden.status, 404);
      assert.equal(hidden.headers.get("Cache-Control"), "no-store");
      assert.ok(await readRecord(`scan:${draftScanId}:target`));
      await updatePlayground(draft.id, { ownerEmail, published: true });
      assert.equal((await targetRoute.GET(request, contextFor(draftScanId))).status, 200);
      await updatePlayground(draft.id, { ownerEmail, slots: [{ index: 0 }, { index: 1 }, { index: 2 }] });
      assert.equal(await readRecord(`scan:${draftScanId}:target`), null);
      assert.equal((await targetRoute.GET(request, contextFor(draftScanId))).status, 404);
    });
    await t.test("legacy published playground products remain readable without prefab fallback", async () => {
      await updatePlayground(draft.id, { ownerEmail, slots: [seed.slots[0], { index: 1 }, { index: 2 }] });
      const rows = await readRecord<Array<{ id: string; published: boolean }>>("playgrounds");
      assert.ok(rows);
      const legacy = rows.find((row) => row.id === draft.id);
      assert.ok(legacy);
      legacy.published = true;
      await writeRecord("playgrounds", rows);
      assert.equal((await getScanProduct(draftScanId)).targetUrl, null);
      assert.equal((await itemRoute.GET(request, contextFor(draftScanId))).status, 200);
      assert.equal((await targetRoute.GET(request, contextFor(draftScanId))).status, 404);
      assert.equal(await readRecord(`scan:${draftScanId}:target`), null);
    });
    await t.test("existing malformed or stale demo targets are not replaced by fallback", async () => {
      for (const existing of [target, fixtures[1], {}, false]) {
        await writeRecord(`scan:${scanId}:target`, existing);
        assert.equal((await getScanProduct(scanId)).targetUrl, null);
        await assert.rejects(getScanTarget(scanId), hasStatus(404));
        assert.deepEqual(await readRecord(`scan:${scanId}:target`), existing);
      }
      const repaired = await targetRoute.PUT(jsonRequest({ ownerEmail, target: fixtures[0] }, "PUT"), contextFor(scanId));
      assert.equal(repaired.status, 200);
      assert.deepEqual(Buffer.from(await getScanTarget(scanId)), rawFixture(fixtures[0]));
    });
    await t.test("standalone POST requires a real target and stores it outside listing metadata", async () => {
      const body = { ownerEmail, title: "Compiled standalone", story: "A product with a real image target.", price: 24, image: seed.slots[0].image!.dataUrl, displayMode: "still" };
      assert.equal((await showcaseRoute.POST(jsonRequest(body))).status, 400);
      assert.equal((await showcaseRoute.POST(jsonRequest({ ...body, title: "a".repeat(61), scanTarget: fixtures[0] }))).status, 400);
      assert.equal((await showcaseRoute.POST(jsonRequest({ ...body, story: "a".repeat(501), scanTarget: fixtures[0] }))).status, 400);
      assert.equal((await showcaseRoute.POST(jsonRequest({ ...body, scanTarget: fixtures[1] }))).status, 400);
      const excessiveTarget = { ...fixtures[0], gzipBase64: "A".repeat(MAX_SCAN_ITEM_BYTES) };
      assert.equal((await showcaseRoute.POST(jsonRequest({ ...body, scanTarget: excessiveTarget }))).status, 413);
      assert.deepEqual(await readRecord("showcases"), null);
      const response = await showcaseRoute.POST(jsonRequest({ ...body, scanTarget: fixtures[0] }));
      assert.equal(response.status, 201);
      const { showcase } = await response.json();
      const standaloneScanId = showcaseScanId(showcase.id);
      const product = await getScanProduct(standaloneScanId);
      assert.equal(product.normalHref, `/showcase/${showcase.id}`);
      assert.equal(product.price, "24");
      assert.deepEqual(product.image, seed.slots[0].image);
      assert.equal(product.targetUrl, `/api/scan/${standaloneScanId}/target`);
      const raw = await targetRoute.GET(request, contextFor(standaloneScanId));
      assert.equal(raw.status, 200);
      assert.deepEqual(Buffer.from(await raw.arrayBuffer()), rawFixture(fixtures[0]));
      assert.equal(JSON.stringify(await readRecord("showcases")).includes("gzipBase64"), false);
      assert.deepEqual(await readRecord(`scan:${standaloneScanId}:target`), fixtures[0]);
      await writeRecord(`scan:${standaloneScanId}:target`, fixtures[1]);
      assert.equal((await getScanProduct(standaloneScanId)).targetUrl, null);
      await repairScanTarget(standaloneScanId, ownerEmail, fixtures[0]);
      assert.deepEqual(Buffer.from(await getScanTarget(standaloneScanId)), rawFixture(fixtures[0]));
    });
    await t.test("legacy standalone photos derive dimensions and never receive seed fallback", async () => {
      await writeCollection("showcases", [{ id, ownerEmail, ownerName: "Owner", title: "Legacy", price: 24, story: "A legacy product story.", image: seed.slots[0].image!.dataUrl, createdAt: "2026-09-01T00:00:00.000Z" }]);
      const product = await getScanProduct(showcaseScanId(id));
      assert.equal(product.targetUrl, null);
      assert.equal(product.normalHref, `/showcase/${id}`);
      assert.equal(product.image.width, seed.slots[0].image!.width);
      assert.equal(product.price, "24");
      assert.equal(await readRecord(`scan:${showcaseScanId(id)}:target`), null);
    });
    await t.test("only active owning sellers can repair scan targets", async () => {
      await writeCollection("accounts", [
        { email: ownerEmail, name: "Owner", role: "seller", status: "canceled" },
        { email: "other@example.test", name: "Other", role: "seller", status: "active" },
        { email: "buyer@demo.com", name: "Buyer", role: "buyer", status: "active" },
      ]);
      for (const deniedId of [scanId, showcaseScanId(id)]) {
        await assert.rejects(repairScanTarget(deniedId, "buyer@demo.com", fixtures[0]), hasStatus(403));
        await assert.rejects(repairScanTarget(deniedId, "other@example.test", fixtures[0]), hasStatus(403));
        await assert.rejects(repairScanTarget(deniedId, ownerEmail, fixtures[0]), hasStatus(403));
        await assert.rejects(repairScanTarget(deniedId, undefined, fixtures[0]), hasStatus(400));
      }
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
