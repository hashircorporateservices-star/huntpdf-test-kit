// The installed app: does voice work on this computer? Three recordings are played into it, so no real microphone is needed. APP = path to the program.
import { chromium } from 'playwright-core'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
const sleep = (n) => new Promise((r) => setTimeout(r, n)); let bad = 0, port = 9340; const ok = (n, c, x = '') => { console.log(c ? 'PASS' : 'FAIL', n, c ? '' : String(x).slice(0, 400)); if (!c) bad++; };
fs.mkdirSync('shots', { recursive: true });
for (const [f, want] of [['merge', 'Merge PDF'], ['settings', 'Settings'], ['weather', 'What do you want to do?']]) {
  const at = ++port, app = spawn(process.env.APP, [...(process.platform === 'linux' ? ['--no-sandbox'] : []), `--remote-debugging-port=${at}`, '--use-fake-device-for-media-stream', ...(process.platform === 'darwin' ? ['--disable-features=AudioServiceSandbox,AudioServiceOutOfProcess'] : []), '--use-file-for-fake-audio-capture=' + fileURLToPath(new URL(`./voice/${f}.wav`, import.meta.url))], { stdio: 'ignore', env: { ...process.env, HUNTPDF_TEST_PROFILE: fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'hv-')) } });
  try {
    let br, p; for (let i = 0; i < 90 && !br; i++) { await sleep(1000); br = await chromium.connectOverCDP(`http://127.0.0.1:${at}`).catch(() => null); } for (let i = 0; i < 60 && !p; i++) { p = br.contexts()[0]?.pages().find((x) => x.url().startsWith('app://')); await sleep(500); }
    const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); await p.waitForSelector('body.ready');
    const t = Date.now(); await p.click('.rail-b.mic'); await p.waitForFunction(() => !document.querySelector('.voice') || document.querySelector('.voice .vr'), null, { timeout: 60000 }).catch(() => {}); const ms = Date.now() - t; await sleep(400);
    const h = await p.innerText('.pane:not([inert]) h1'), box = (await p.locator('.voice').count()) ? (await p.innerText('.voice')).replace(/\n+/g, ' | ') : ''; await p.screenshot({ path: `shots/voice-${process.platform}-${f}.png` }).catch(() => {});
    ok(`voice ${f}, ${ms} ms with the speech`, h === want && (f !== 'weather' || /No tool fits|Did you mean/.test(box)), h + ' / ' + box); ok('no errors', !errs.length, errs.join(' | ')); await br.close().catch(() => {});
  } catch (e) { ok('voice ' + f, false, e.message); }
  app.kill(); await sleep(1500);
}
console.log(bad ? bad + ' FAILED' : 'VOICE TEST PASSED'); process.exit(bad ? 1 : 0);
