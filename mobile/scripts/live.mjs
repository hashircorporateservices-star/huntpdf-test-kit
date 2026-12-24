// node scripts/live.mjs <built app folder> <output folder> [version]
// Needs the private update key: LIVE_KEY=/path/huntpdf-update-key.pem (the owner keeps it, never in git). Without it no update is made.
// Makes the self-update for installed phone apps (read by src/live.ts): a list of files with their fingerprints, and the files.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync } from "node:fs";
import { createHash, createPrivateKey, sign } from "node:crypto";
import { extname, join, relative } from "node:path";
const [from, out, version = JSON.parse(readFileSync("package.json", "utf8")).version] = process.argv.slice(2);
const shell = readFileSync("src/live.ts", "utf8").match(/SHELL = (\d+)/)[1], files = {};
if (!process.env.LIVE_KEY) { console.log("\n*** LIVE_KEY is not set: no self-update made. Installed apps keep the version they have. ***\n"); process.exit(0); }
rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, "f"), { recursive: true });
for (const e of readdirSync(from, { recursive: true, withFileTypes: true })) {
  if (!e.isFile() || /^(cordova|cordova_plugins)\.js$/.test(e.name)) continue;
  const p = join(e.parentPath, e.name), sum = createHash("sha256").update(readFileSync(p)).digest("hex");
  files[relative(from, p).replaceAll("\\", "/")] = sum; copyFileSync(p, join(out, "f", sum + extname(p)));
}
if (!files["index.html"]) throw new Error("no index.html in " + from);
const text = [shell, version, ...Object.keys(files).sort().map((f) => `${f} ${files[f]}`)].join("\n"); // the same text as in src/live.ts
const sig = sign("sha256", Buffer.from(text), { key: createPrivateKey(readFileSync(process.env.LIVE_KEY)), dsaEncoding: "ieee-p1363" }).toString("base64");
writeFileSync(join(out, shell + ".json"), JSON.stringify({ version, files, sig }));
console.log("self-update", version, "for app shell", shell, Object.keys(files).length, "files");
