#!/usr/bin/env node
/** Emulate a 390px phone through CDP and report layout overflow + save a shot. */
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_TO_OPEN = process.argv[2] || 'http://127.0.0.1:4173/';
const OUT = process.argv[3] || 'C:/Users/246667/.capy/work/shots/mobile.png';
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const profile = mkdtempSync(join(tmpdir(), 'capy-mob-'));

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`, 'about:blank'
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target = null;
for (let i = 0; i < 40 && !target; i++) {
  await sleep(250);
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    target = list.find((t) => t.type === 'page');
  } catch (e) {}
}
if (!target) { console.error('no devtools target'); chrome.kill(); process.exit(1); }

const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result); pending.delete(msg.id); }
});
await new Promise((r) => ws.addEventListener('open', r));
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Page.enable');
await send('Page.navigate', { url: URL_TO_OPEN });
await sleep(3500);

const res = await send('Runtime.evaluate', {
  returnByValue: true,
  expression: `(() => {
    const w = innerWidth;
    const bad = [...document.querySelectorAll('body *')]
      .map(e => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && (r.right > w + 1 || r.left < -1))
      .filter(({ e }) => !e.closest('.marquee-wrap') && !e.classList.contains('skip'))
      .slice(0, 10)
      .map(({ e, r }) => (e.tagName + '.' + e.className).slice(0, 48) + ' → ' + Math.round(r.right));
    return { innerWidth: w, scrollWidth: document.documentElement.scrollWidth, bad,
             cards: document.querySelectorAll('.card').length };
  })()`
});
console.log(JSON.stringify(res.result.value, null, 1));

await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 2400, deviceScaleFactor: 2, mobile: true });
await sleep(800);
const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
writeFileSync(OUT, Buffer.from(shot.data, 'base64'));
console.log('saved', OUT);
ws.close();
chrome.kill();
