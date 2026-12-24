// The installed app: does the speech model load and understand on this computer? (three recordings, no real microphone needed)
import { start, ok, report } from './lib.mjs'; import { fileURLToPath } from 'node:url';
for (const [f, want] of [['merge', 'Merge PDF'], ['settings', 'Settings'], ['weather', 'What do you want to do?']]) {
  const { app, page: p, errors } = await start({ tabs: true, args: ['--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + fileURLToPath(new URL(`./voice/${f}.wav`, import.meta.url))] });
  const t = Date.now(); await p.click('.rail-b.mic'); await p.waitForFunction(() => !document.querySelector('.voice') || document.querySelector('.voice .vr'), null, { timeout: 60000 }).catch(() => {});
  const h = await p.innerText('.pane:not([inert]) h1'), box = (await p.locator('.voice').count()) ? await p.innerText('.voice') : ''; ok(`voice ${f} (${Date.now() - t} ms)`, h === want && (f !== 'weather' || !!box), h + ' / ' + box.replace(/\n+/g, ' | ')); ok('no errors', !errors.length, errors.join(' | ').slice(0, 300)); await app.close();
}
report();
