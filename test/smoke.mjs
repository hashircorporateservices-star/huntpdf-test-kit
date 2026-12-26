// The installed program on a real Windows, Mac or Linux machine. APP = path to the program.
import { chromium } from 'playwright-core'; import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { PDFDocument } from 'pdf-lib';
const D = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'hunt pdf ')); fs.cpSync('test/data', D, { recursive: true }); fs.mkdirSync('shots', { recursive: true }); const port = 9333; let bad = 0;
const ok = (n, c, x = '') => { console.log(c ? 'PASS' : 'FAIL', n, c ? '' : String(x).slice(0, 500)); if (!c) bad++; };
const run = (...a) => spawn(process.env.APP, [...(process.platform === 'linux' ? ['--no-sandbox'] : []), `--remote-debugging-port=${port}`, ...a], { stdio: 'inherit', env: { ...process.env, HUNTPDF_TEST_PROFILE: path.join(D, 'profile') } });
const F = (n) => path.join(D, n), pages = async (f) => (await PDFDocument.load(fs.readFileSync(f), { ignoreEncryption: true })).getPageCount(), sleep = (n) => new Promise((r) => setTimeout(r, n));
console.log('folder', D); const app = run(F('b.pdf')); let br; for (let i = 0; i < 90 && !br; i++) { await sleep(1000); br = await chromium.connectOverCDP(`http://127.0.0.1:${port}`).catch(() => null); } if (!br) { console.log('FAIL did not start'); process.exit(1); }
let p; for (let i = 0; i < 60 && !p; i++) { p = br.contexts()[0]?.pages().find((x) => x.url().startsWith('app://')); await sleep(500); }
p.setDefaultTimeout(90000); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => console.log('  console:', m.type(), m.text().slice(0, 400))); const shot = (n) => p.screenshot({ path: `shots/${process.platform}-${process.arch}-${n}.png` }).catch(() => {});
try {
  await p.waitForSelector('.textLayer span'); ok('opens a PDF', /Beta page 1/.test(await p.innerText('.textLayer >> nth=0'))); await shot('reader');
  const use = async (id, title, files, before) => { for (const f of files) { run(`--tool=${id}`, F(f)); } await p.waitForFunction(([t, n]) => document.querySelector('.pane:not([inert]) .head h1')?.textContent === t && document.querySelectorAll('.pane:not([inert]) .file.ok').length >= n, [title, files.length]); await before?.(); await p.click('.pane:not([inert]) .btn.big:not([disabled])'); await p.waitForSelector('.pane:not([inert]) .done', { timeout: 240000 }); return { t: await p.innerText('.pane:not([inert]) .done'), f: await p.$$eval('.pane:not([inert]) .done .file b[title]', (b) => b.map((x) => x.title)) }; };
  let r = await use('merge', 'Merge PDF', ['a.pdf', 'b.pdf']); ok('merge', await pages(r.f[0]) === 8, r.t); await shot('merge');
  r = await use('compress', 'Compress PDF', ['photos.pdf']); ok('compress', /\d\d% smaller/.test(r.t) && await pages(r.f[0]) === 3, r.t); await shot('compress');
  r = await use('ocr', 'OCR PDF', ['scan.pdf']); ok('ocr', /words are now searchable/.test(r.t), r.t);
  r = await use('textToPdf', 'Text or CSV to PDF', ['notes.txt']); ok('text to PDF', await pages(r.f[0]) >= 1, r.t);
  r = await use('imagesToPdf', 'Images to PDF', ['clear.png']); ok('image to PDF', await pages(r.f[0]) === 1, r.t);
  r = await use('pdfToImages', 'PDF to JPG or PNG', ['a.pdf']); ok('PDF to images', fs.readdirSync(F('a-images')).length === 5, r.t);
  r = await use('protect', 'Protect PDF', ['a.pdf'], async () => { await p.fill('.pane:not([inert]) [data-o=password]', 'x1'); await p.fill('.pane:not([inert]) [data-o=confirm]', 'x1'); }); ok('protect', fs.readFileSync(r.f[0], 'latin1').includes('/AESV3'), r.t);
  await p.click('.rail-b >> nth=-1'); await sleep(300); ok('update section', (await p.locator('.upd').count()) === (process.env.EXPECT_MANAGED ? 0 : 1));
  await p.click('.rail-b.quick'); await p.fill('.pal-q', 'split'); await p.keyboard.press('Enter'); await sleep(400); ok('quick search: split + Enter', (await p.innerText('.pane:not([inert]) h1')) === 'Split PDF'); ok('no microphone button', !(await p.locator('.mic, [title="Speak a command"]').count()));
  await p.click('.rail-b >> nth=0'); await sleep(500); await shot('home'); ok('folder zones', (await p.locator('.zone').count()) === 4); ok('no errors', !errs.length, errs.join());
} catch (e) { ok('finished', false, e.stack); console.log(await p.evaluate(() => JSON.stringify({ vis: document.visibilityState, focus: document.hasFocus(), size: [innerWidth, innerHeight], text: document.body.innerText.slice(0, 900), view: document.querySelector('.rd-view')?.innerHTML.slice(0, 700) })).catch(String)); await shot('stuck'); }
await br.close().catch(() => {}); app.kill(); console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
