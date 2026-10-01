import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const destination = path.join(root, "src/vendor/mindar");
const base = "https://unpkg.com/mind-ar@1.2.5/dist/";
const files = {
  "mindar-image.prod.js": "a21eef9a98ed73aee589a219b35e580c50b501c6f50f88d6eed16dcef9b8dec2",
  "mindar-image-three.prod.js": "29c8bd077a2b3777ee48a07575004acd947f18f03bf054ce28a21d454ea26f4f",
  "controller-mGt1s8dJ.js": "98a90806c01077a46fc5a3daddc6441ac9d61c5b85b3cc09d3f0b2087d228713",
  "ui-fBadYuor.js": "aed9538fec28fecfb0a564da48fbf053ac2549d3314746e67182d381b3a24c31",
};
await mkdir(destination, { recursive: true });
for (const [name, hash] of Object.entries(files)) {
  const response = await fetch(`${base}${name}`);
  if (!response.ok) throw new Error(`MindAR download failed: ${name} (${response.status})`);
  const original = await response.text();
  if (createHash("sha256").update(original).digest("hex") !== hash) throw new Error(`MindAR integrity mismatch: ${name}`);
  const source = (name === "mindar-image-three.prod.js"
    ? original.replaceAll("sRGBEncoding", "SRGBColorSpace").replaceAll(".outputEncoding", ".outputColorSpace")
    : original)
    .replaceAll('require("node-fetch")', 'globalThis.fetch.bind(globalThis)')
    .replaceAll('require("util")', '({ TextEncoder: globalThis.TextEncoder, TextDecoder: globalThis.TextDecoder })')
    .replaceAll('require("string_decoder")', '(() => { throw new Error("Node-only string decoding is unavailable in this browser build."); })()')
    .replaceAll('require("fs")', '(() => { throw new Error("Local file access is unavailable in this browser build."); })()');
  await writeFile(path.join(destination, name), source);
  console.log(name, "upstream SHA256", createHash("sha256").update(original).digest("hex"));
}
const license = await fetch("https://raw.githubusercontent.com/hiukim/mind-ar-js/v1.2.5/LICENSE");
if (!license.ok) throw new Error("Could not retrieve the MindAR MIT license.");
await writeFile(path.join(destination, "LICENSE"), await license.text());
