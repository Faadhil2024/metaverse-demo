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
  return path.join(dir, `${collection}.json`);
}

async function upstashCmd(cmd: unknown[]) {
  const res = await fetch(upstash!.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${upstash!.token}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  return (await res.json()).result as string | null;
}

export async function readCollection<T>(collection: string): Promise<T[]> {
  if (upstash) {
    const raw = await upstashCmd(["GET", `metaverse:${collection}`]);
    return raw ? (JSON.parse(raw) as T[]) : ((seeds[collection] ?? []) as T[]);
  }
  try {
    return JSON.parse(await fs.readFile(filePath(collection), "utf8")) as T[];
  } catch {
    return (seeds[collection] ?? []) as T[];
  }
}

export async function writeCollection<T>(collection: string, items: T[]) {
  if (upstash) {
    await upstashCmd(["SET", `metaverse:${collection}`, JSON.stringify(items)]);
    return;
  }
  const file = filePath(collection);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(items, null, 2));
}

export const storageBackend = upstash ? "upstash" : process.env.VERCEL ? "tmp-file" : "file";
