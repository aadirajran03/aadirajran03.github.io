#!/usr/bin/env node
/**
 * Capture real screenshots of every cloned repo that ships an index.html,
 * so cards show the actual project instead of placeholder art.
 *
 *   node src/shots.mjs [srcDir] [outDir]
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';

const SRC = resolve(process.argv[2] || 'C:/Users/246667/.capy/work/gsrc');
const OUT = resolve(process.argv[3] || 'assets/img/shots');
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
mkdirSync(OUT, { recursive: true });

const winPath = (p) => p.replace(/\\/g, '/');
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

for (const name of readdirSync(SRC)) {
  const dir = join(SRC, name);
  const entry = join(dir, 'index.html');
  if (!existsSync(entry)) continue;
  const out = join(OUT, slug(name) + '.png');
  if (existsSync(out) && statSync(out).size > 0) { console.log('skip', slug(name)); continue; }

  try {
    execFileSync(CHROME, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-sandbox',
      '--allow-file-access-from-files', '--force-device-scale-factor=1',
      '--window-size=1440,900', '--virtual-time-budget=8000',
      `--screenshot=${winPath(out)}`,
      'file:///' + winPath(entry)
    ], { stdio: 'ignore', timeout: 45000 });
  } catch (e) {
    console.log('FAILED', slug(name), String(e.message).slice(0, 80));
    continue;
  }

  if (!existsSync(out)) { console.log('FAILED', slug(name)); continue; }
  const bytes = statSync(out).size;
  if (bytes < 20000) { unlinkSync(out); console.log('blank ', slug(name)); continue; }
  console.log('ok     ', slug(name), bytes);
}
