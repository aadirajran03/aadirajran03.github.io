#!/usr/bin/env node
/**
 * Snapshot GitHub's traffic data into data/traffic.json.
 *
 * GitHub only exposes 14 days of views/clones per repository and never exposes
 * profile-page visits, so this script merges each run into the existing file:
 * history accumulates here even though the API window keeps sliding.
 *
 *   GITHUB_TOKEN=... node src/traffic.mjs
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'data/traffic.json');
const TOKEN = process.env.GH_TRAFFIC_TOKEN || process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
const OWNER = 'aadirajran03';

if (!TOKEN) {
  console.error('No token in GH_TRAFFIC_TOKEN / GITHUB_TOKEN — traffic snapshot skipped.');
  process.exit(0);
}

const api = async (path) => {
  const res = await fetch('https://api.github.com' + path, {
    headers: {
      Authorization: 'Bearer ' + TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }
  });
  if (res.status === 204) return null;
  if (!res.ok) {
    const text = await res.text();
    throw new Error(path + ' → ' + res.status + ' ' + text.slice(0, 120));
  }
  return res.json();
};

const day = (iso) => String(iso).slice(0, 10);

const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const days = { ...(previous.days || {}) };
const bump = (d, field, value) => {
  if (!days[d]) days[d] = { views: 0, uniques: 0, clones: 0, cloneUniques: 0 };
  days[d][field] = (days[d][field] || 0) + (value || 0);
};

const repos = await api(`/users/${OWNER}/repos?per_page=100&sort=pushed&affiliation=owner`);
const repoRows = [];
const referrers = new Map();
const paths = new Map();
let apiHits = 0;

for (const repo of repos) {
  const base = `/repos/${OWNER}/${repo.name}`;
  try {
    const views = await api(base + '/traffic/views?per=day');
    apiHits++;
    const clones = await api(base + '/traffic/clones?per=day');
    apiHits++;

    let v = 0, u = 0, c = 0;
    for (const point of views?.views || []) {
      bump(day(point.timestamp), 'views', point.count);
      bump(day(point.timestamp), 'uniques', point.uniques);
      v += point.count;
      u += point.uniques;
    }
    for (const point of clones?.clones || []) {
      bump(day(point.timestamp), 'clones', point.count);
      bump(day(point.timestamp), 'cloneUniques', point.uniques);
      c += point.count;
    }

    if (v > 0) {
      repoRows.push({ repo: repo.name, views: v, uniques: u, clones: c, url: repo.html_url });
      for (const ref of (await api(base + '/traffic/popular/referrers')) || []) {
        apiHits++;
        referrers.set(ref.referrer, (referrers.get(ref.referrer) || 0) + ref.count);
      }
      for (const p of (await api(base + '/traffic/popular/paths')) || []) {
        apiHits++;
        paths.set(p.path, (paths.get(p.path) || 0) + p.count);
      }
    }
  } catch (e) {
    console.warn('skip', repo.name, String(e.message).slice(0, 100));
  }
}

repoRows.sort((a, b) => b.views - a.views);

const payload = {
  updated: new Date().toISOString(),
  source: 'GitHub traffic API (14-day sliding window, merged into history)',
  owner: OWNER,
  reposTracked: repos.length,
  days,
  repos: repoRows,
  referrers: [...referrers.entries()]
    .map(([referrer, count]) => ({ referrer, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12),
  paths: [...paths.entries()]
    .map(([path, count]) => ({ path, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)
};

mkdirSync(join(root, 'data'), { recursive: true });
writeFileSync(OUT, JSON.stringify(payload, null, 2) + '\n');

const last7 = Object.keys(days).sort().slice(-7);
const window = last7.reduce((acc, d) => acc + days[d].views, 0);
console.log(`traffic.json written · ${apiHits} API calls · ${Object.keys(days).length} days archived · ${window} views in the last 7 archived days`);
