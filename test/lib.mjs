import os from 'node:os';
import { _electron } from 'playwright-core';
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process';
export const FX = process.env.FX || '/tmp/fx', OUT = process.env.OUT || '/tmp/out';
export async function start({ args = [], profile = path.join(process.platform === 'win32' ? os.tmpdir() : '/tmp', 'prof-') + Math.random().toString(36).slice(2), size, tabs } = {}) {
  const bin = process.env.APP; // set to test the packaged app
  const app = await _electron.launch({ colorScheme: null, executablePath: bin || undefined, args: [...(bin ? [] : ['.']), '--no-sandbox', ...args], env: { ...process.env, HUNTPDF_TEST_PROFILE: profile } });
  const page = await app.firstWindow(); const errors = [];
  page.on('pageerror', (e) => errors.push('page: ' + e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/too damaged to repair/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.waitForSelector('body.ready'); if (size) await app.evaluate(({ BrowserWindow }, s) => BrowserWindow.getAllWindows()[0].setSize(...s), size);
  // The older tests work with one document at a time: going to another screen closes the open tab first. tabs.mjs turns this off.
  const click = page.click.bind(page); if (!tabs) page.click = async (sel, o) => {
    if (sel.startsWith('.rail-b')) for (let i = 0; await page.locator('.tab.on .tab-x').count(); i++) { if (i > 20) throw new Error('a tab does not close');
      await click('.tab.on .tab-x'); await page.waitForTimeout(60);
      if (await page.locator('dialog[open]').count()) { if (sel.endsWith('nth=0')) return; await click('dialog[open] .btn:not(.main)'); await page.waitForTimeout(60); }
    }
    return click(sel, o);
  };
  return { app, page, errors, profile };
}
export const pick = (app, files) => app.evaluate(({ dialog }, f) => { dialog.showOpenDialog = async () => ({ canceled: !f.length, filePaths: f }); }, files);
export const sh = (c, ...a) => { const r = spawnSync(c, a, { encoding: 'utf8', maxBuffer: 1e8 }); return (r.stdout || '') + (r.stderr || ''); };
export const text = (f, ...a) => sh('pdftotext', '-layout', ...a, f, '-');
export const npages = (f) => +sh('qpdf', '--show-npages', f).trim();
export const valid = (f) => { const r = spawnSync('qpdf', ['--check', f], { encoding: 'utf8' }); return r.status === 0; };
export const info = (f) => sh('pdfinfo', f);
let pass = 0; const fails = [];
export const ok = (name, cond, extra = '') => { if (cond) { pass++; } else { fails.push(name); console.log('FAIL', name, String(extra).slice(0, 400)); } };
export const report = () => { console.log(`${pass} passed, ${fails.length} failed`); process.exitCode = fails.length ? 1 : 0; };
export { fs, path };
