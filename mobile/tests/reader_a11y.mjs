// What an Android screen reader is given on the reading screen: every page must be its own item.
import { spawnSync } from "node:child_process"; import { setTimeout as s } from "node:timers/promises";
const adb = (...a) => spawnSync("adb", a, { encoding: "utf8", maxBuffer: 1e8 }).stdout, PKG = "com.huntpdf.app", file = process.argv[2];
adb("push", file, "/sdcard/Download/a11y.pdf"); adb("shell", "content", "call", "--uri", "content://media", "--method", "scan_volume", "--arg", "external_primary"); await s(5000);
const id = [...adb("shell", "content", "query", "--uri", "content://media/external/file", "--projection", "_id:_display_name").matchAll(/_id=(\d+), _display_name=a11y\.pdf/g)][0][1];
adb("shell", "am", "start", "-W", "-a", "android.intent.action.VIEW", "-t", "application/pdf", "-d", `content://media/external/file/${id}`, "--grant-read-uri-permission", "-n", `${PKG}/.MainActivity`);
let pages = [], nodes = []; for (let i = 0; i < 20 && !nodes.some((n) => /^Page 1\b/.test(n.t)); i++) { await s(3000); adb("shell", "uiautomator", "dump", "/sdcard/ui.xml"); const x = adb("shell", "cat", "/sdcard/ui.xml"); nodes = [...x.matchAll(/<node [^>]*>/g)].map(([n]) => ({ t: n.match(/ text="([^"]*)"/)?.[1] || n.match(/content-desc="([^"]*)"/)?.[1] || "", f: /focusable="true"/.test(n), b: n.match(/bounds="([^"]*)"/)?.[1] })); }
for (const n of nodes.filter((n) => n.t)) console.log("ITEM", n.f ? "focusable" : "text", n.b, JSON.stringify(n.t.slice(0, 160)));
pages = nodes.filter((n) => /^Page \d+/.test(n.t)); const merged = pages.some((n) => (n.t.match(/Page \d+/g) || []).length > 1);
console.log("PAGE ITEMS", pages.length, merged ? "MERGED" : "SEPARATE"); process.exit(pages.length > 1 && !merged ? 0 : 1);
