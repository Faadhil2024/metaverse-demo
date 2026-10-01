// Demo-grade record store. NOT a database and NOT secure.
//
// Backends (picked automatically):
//  1. Upstash Redis REST  – if UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are set.
//     Persists across requests and deploys. Recommended for a live demo.
//  2. Flat JSON file      – data/runtime/<collection>.json locally (gitignored).
//     On Vercel the filesystem is read-only except /tmp, so writes go to /tmp and
//     are LOST on cold starts / redeploys. Seed data (data/accounts.json) is
//     bundled and always available, so the demo accounts always exist.
import { promises as fs } from "fs";
import path from "path";
import seedAccounts from "../../data/accounts.json";

const seeds: Record<string, unknown[]> = { accounts: seedAccounts, showcases: [], orders: [] };

const upstash =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? { url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN }
    : null;

function filePath(collection: string) {
  const dir = process.env.VERCEL ? "/tmp/metaverse-demo" : path.join(process.cwd(), "data", "runtime");
  return path.join(dir, `${encodeURIComponent(collection)}.json`);
}

async function upstashCmd(cmd: unknown[]) {
  const res = await fetch(upstash!.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${upstash!.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  const payload = await res.json();
  if (payload.error) throw new Error(`Upstash: ${payload.error}`);
  return payload.result as string | null;
}

export async function readRecord<T>(key: string): Promise<T | null> {
  if (upstash) {
    const raw = await upstashCmd(["GET", `metaverse:${key}`]);
    return raw === null ? null : (JSON.parse(raw) as T);
  }
  try {
    return JSON.parse(await fs.readFile(filePath(key), "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function writeRecord<T>(key: string, value: T): Promise<void> {
  if (upstash) {
    const result = await upstashCmd(["SET", `metaverse:${key}`, JSON.stringify(value)]);
    if (result !== "OK") throw new Error("Storage write was not acknowledged.");
    return;
  }
  const file = filePath(key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${crypto.randomUUID()}.tmp`;
  try {
    await fs.writeFile(temporary, JSON.stringify(value, null, 2));
    await fs.rename(temporary, file);
  } catch (error) {
    await fs.unlink(temporary).catch(() => undefined);
    throw error;
  }
}

export async function deleteRecord(key: string): Promise<void> {
  if (upstash) {
    await upstashCmd(["DEL", `metaverse:${key}`]);
    return;
  }
  try {
    await fs.unlink(filePath(key));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}

export async function readCollection<T>(collection: string): Promise<T[]> {
  return (await readRecord<T[]>(collection)) ?? ((seeds[collection] ?? []) as T[]);
}

export async function writeCollection<T>(collection: string, items: T[]) {
  await writeRecord(collection, items);
}

export const storageBackend = upstash ? "upstash" : process.env.VERCEL ? "tmp-file" : "file";
