// node tests/live_fixture.mjs <web files of a TEST copy of the app>
// Points the test copy at http://localhost:8123 and makes three updates for it: a good one, one that cannot start, one with a damaged file, one signed by somebody else.
import { readFileSync, writeFileSync, readdirSync, cpSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { generateKeyPairSync } from "node:crypto";
const pub = process.argv[2], real = JSON.parse(readFileSync("package.json", "utf8")).version;
const js = (dir, f) => { for (const n of readdirSync(`${dir}/assets`).filter((n) => n.endsWith(".js"))) { const p = `${dir}/assets/${n}`, a = readFileSync(p, "utf8"), b = f(a, n); if (a !== b) writeFileSync(p, b); } };
const pair = () => generateKeyPairSync("ec", { namedCurve: "P-256", privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "der" } });
const ours = pair(), other = pair(), key = readFileSync("src/live.ts", "utf8").match(/const KEY = "([^"]+)"/)[1];
writeFileSync("live-ours.pem", ours.privateKey); writeFileSync("live-other.pem", other.privateKey);
let hits = 0; js(pub, (s) => s.replaceAll("https://huntpdf.com/app/live/", () => (hits++, "http://localhost:8123/")).replaceAll(key, ours.publicKey.toString("base64"))); if (hits !== 1) throw new Error("address found " + hits + " times");
const main = readFileSync(`${pub}/index.html`, "utf8").match(/assets\/(index-[\w-]+\.js)/)[1];
for (const [kind, v] of [["good", "99.0.0"], ["bad", "99.0.1"], ["damaged", "99.0.2"], ["foreign", "99.0.3"]]) {
  const t = `live-tmp`, out = `live-${kind}`; rmSync(t, { recursive: true, force: true }); cpSync(pub, t, { recursive: true });
  js(t, (s, n) => (kind === "bad" && n === main ? 'throw new Error("this version is broken on purpose")' : s.replaceAll(real, v)));
  execFileSync("node", ["scripts/live.mjs", t, out, v], { stdio: "inherit", env: { ...process.env, LIVE_KEY: kind === "foreign" ? "live-other.pem" : "live-ours.pem" } });
  if (kind === "damaged") { const m = JSON.parse(readFileSync(`${out}/1.json`, "utf8")); writeFileSync(`${out}/f/${m.files[`assets/${main}`]}.js`, "alert('not ours')"); }
}
