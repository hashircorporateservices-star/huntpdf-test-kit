// The app updates itself (src/live.ts), on an Android emulator with the test copy made by live_fixture.mjs.
import { _android } from "playwright";
import { spawnSync, spawn } from "node:child_process";
import { writeFileSync, readFileSync } from "node:fs";
import assert from "node:assert";
const PKG = "com.huntpdf.app", real = JSON.parse(readFileSync("package.json", "utf8")).version;
const adb = (...a) => spawnSync("adb", a, { encoding: "utf8", maxBuffer: 1e8 }).stdout, wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), say = (...a) => console.log("•", ...a);
const [device] = await _android.devices({ omitDriverInstall: true });
const serve = (k) => writeFileSync("live-now.txt", k), server = spawn("python3", ["tests/live_server.py"], { stdio: "inherit" });
const page = async () => { const p = await (await device.webView({ pkg: PKG }, { timeout: 60000 })).page(); p.setDefaultTimeout(60000); return p; };
const open = async () => { adb("shell", "am", "force-stop", PKG); await wait(2); adb("shell", "am", "start", "-W", "-n", `${PKG}/.MainActivity`); };
const version = async () => { // a version that starts replaces the page, so ask again if it goes away
  for (let i = 0; ; i++) try { const p = await page(); await p.waitForSelector(".hero"); await wait(2); await p.locator("[data-tab=more]").click(); const t = await p.locator(".tabs-view").innerText(); return [t.match(/\d+\.\d+\.\d+/)[0], p]; } catch (e) { if (i === 3) throw e; await wait(3); }
};
const saved = (p) => p.evaluate(async () => JSON.parse((await Capacitor.nativePromise("Preferences", "get", { key: "live" })).value || "null"));
const until = async (p, v, s) => { for (let i = 0; i < s; i++) { if ((await saved(p))?.version === v) return i; await wait(1); } return -1; };
let bad = 0; const check = (n, ok, m = "") => { console.log(ok ? "OK" : "FAILED", n, m); if (!ok) bad = 1; };
try {
  adb("uninstall", PKG); adb("install", process.argv[2]); adb("reverse", "tcp:8123", "tcp:8123");
  serve("live-good"); await open(); let [v, p] = await version(); check("starts with the version from the store", v === real, v);
  await p.evaluate(() => Capacitor.nativePromise("Preferences", "set", { key: "mine", value: "kept" }));
  const s = await until(p, "99.0.0", 120); check("downloads the new version by itself", s >= 0, `${s} seconds`); say(readFileSync("live-asked.txt", "utf8").split("\n").length - 1, "requests for", Object.keys(JSON.parse(readFileSync("live-good/1.json", "utf8")).files).length, "files");
  await open(); [v, p] = await version(); check("the next opening shows the new version", v === "99.0.0", v);
  check("the person's things are still there", (await p.evaluate(async () => (await Capacitor.nativePromise("Preferences", "get", { key: "mine" })).value)) === "kept");
  serve("live-none"); await open(); [v] = await version(); check("it stays, also when the website cannot be reached", v === "99.0.0", v);
  serve("live-bad"); await open(); [v, p] = await version(); check("(a broken version arrives)", (await until(p, "99.0.1", 120)) >= 0);
  await open(); await wait(22); [v] = await version(); check("a version that cannot start is dropped by itself", v === real, v);
  await open(); [v, p] = await version(); check("then the last good version is back", v === "99.0.0", v); await wait(15); await open(); [v] = await version(); check("the broken one is not tried again", v === "99.0.0", v);
  serve("live-damaged"); await open(); [v, p] = await version(); check("a damaged or changed file is refused", (await until(p, "99.0.2", 30)) < 0);
  serve("live-foreign"); await open(); [v, p] = await version(); check("an update without HuntPDF's signature is refused", (await until(p, "99.0.3", 30)) < 0);
} catch (e) { bad = 1; console.log("FAILED", String(e?.stack || e).slice(0, 1500)); }
writeFileSync("shots/live.png", spawnSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 1e8 }).stdout);
server.kill(); adb("uninstall", PKG); console.log("SELF-UPDATE", bad ? "FAILED" : "PASSED"); process.exit(bad);
