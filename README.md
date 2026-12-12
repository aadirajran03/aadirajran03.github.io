<div align="center">

# Aadi Ranpise — Portfolio

**A dynamic, animated portfolio that reads my GitHub repositories live.**

[![Live site](https://img.shields.io/badge/live-aadirajran03.github.io-8b5cf6?style=for-the-badge&labelColor=0b0e16)](https://aadirajran03.github.io/)
[![Repositories](https://img.shields.io/badge/projects-49-22d3ee?style=for-the-badge&labelColor=0b0e16)](https://aadirajran03.github.io/#projects)
[![GitHub Pages](https://img.shields.io/badge/hosted%20on-GitHub%20Pages-a3e635?style=for-the-badge&labelColor=0b0e16)](https://pages.github.com/)

</div>

![Portfolio preview](assets/img/preview.jpg)

---

## What this is

A single-page portfolio for **Aadi Ranpise** ([@aadirajran03](https://github.com/aadirajran03)) that presents 49 real
repositories — computer-vision tools in Python, Flask services, React Native apps and p5.js games.

Two things make it different from a static template:

1. **It is genuinely dynamic.** Every visit re-fetches the GitHub API, refreshes stars and
   push dates, and appends any repository that did not exist at build time — so pushing new
   code updates the site without a redeploy.
2. **The screenshots are real.** Thirteen of the projects were cloned, rendered in headless
   Chrome and captured, so the cards show the actual archery game, ship game, tutorial hub and
   greenhouse scene instead of stock art. Projects with no UI get generated SVG poster art
   derived from their own repository name.

## Features

- Animated hero: drifting aurora, staggered headline reveal, typewriter roles, count-up stats,
  a live GitHub terminal card, orbit ring and shortcut chips
- Scroll-reveal, cursor spotlight on cards, scroll progress bar, active-section navigation
- Search (`/` to focus), category filters with live counts, sort by newest or A–Z, shareable
  `?q=`/`?f=` URLs
- Light and dark themes with system preference detection and persistence
- Fully responsive down to 390px (verified with CDP device emulation — zero horizontal overflow)
- `prefers-reduced-motion` respected everywhere
- SEO: canonical URL, Open Graph + Twitter cards with a generated 1200×630 image,
  JSON-LD (`Person`, `WebSite`, `CollectionPage` + project `ItemList`), `sitemap.xml`,
  `robots.txt`, IndexNow key, and every project card present in the served HTML so crawlers
  do not depend on JavaScript
- No frameworks, no build dependencies, no tracking scripts

## Stack

Vanilla HTML, CSS and JavaScript. Node.js is used only for the build and tooling scripts.

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | Generated page — full markup, all projects rendered statically |
| `assets/css/app.css` | Design system, layout and animation (source: `src/styles.css`) |
| `assets/js/app.js` | Theme, typing, counters, reveal, search/filter, live GitHub sync |
| `assets/js/render.js` | Card renderer shared by the build step and the browser |
| `assets/img/shots/` | Screenshots captured from the projects themselves |
| `assets/img/og.png` | 1200×630 social preview used by Open Graph |
| `src/build.mjs` | Build: snapshot + curated copy → `index.html`, `sitemap.xml`, `robots.txt` |
| `src/curated.json` | Hand-written title, summary, tags and category for each repository |
| `src/repos.snapshot.json` | GitHub repository snapshot used at build time |
| `src/shots.mjs` | Headless-Chrome screenshot capture for repos with an `index.html` |
| `src/mobile.mjs` | CDP device emulation check for layout overflow |

## Build

```bash
node src/build.mjs                        # regenerate index.html, sitemap.xml, robots.txt
node src/build.mjs https://example.com/   # ...with a different canonical URL
```

Refresh the GitHub snapshot, then rebuild:

```bash
curl -s "https://api.github.com/users/aadirajran03/repos?per_page=100&sort=pushed" \
  -o src/repos.snapshot.json
node src/build.mjs
```

Capture screenshots for any newly added HTML project:

```bash
node src/shots.mjs path/to/cloned/repos assets/img/shots
```

## Traffic monitor

**https://aadirajran03.github.io/monitor.html** tracks how many people visit — no cookies, no backend, no third-party dashboard login.

| Number | Source | Refresh |
| --- | --- | --- |
| Site visits, per day and all-time | cookie-free hit counter, one integer per browser per day, stored via [Abacus](https://abacus.jasoncameron.dev) | automatic on every visit |
| Repository views, uniques and clones | GitHub's own traffic API, 14-day window | `node src/traffic.mjs` |
| Top repositories and referrers | same API | `node src/traffic.mjs` |

GitHub only keeps 14 days of traffic, so `src/traffic.mjs` **merges** each run into
`data/traffic.json`: the archive grows every day instead of sliding away.

To refresh that archive automatically, install the daily workflow — this needs a token with the
`workflow` scope, because GitHub refuses workflow files pushed with a `repo`-scoped token:

1. Copy [src/github/traffic-snapshot.yml](src/github/traffic-snapshot.yml) to `.github/workflows/traffic.yml`
   (or paste it at https://github.com/aadirajran03/aadirajran03.github.io/new/main/.github/workflows/traffic.yml)
2. Settings → Secrets and variables → Actions → new secret `GH_TRAFFIC_TOKEN` (classic PAT, `repo` scope)
3. Actions → *Traffic snapshot* → Run workflow

Profile-page visits (`github.com/aadirajran03`) cannot be measured: GitHub shows that number to
nobody, including the owner, and exposes no API for it.

## Deploy

Hosted on GitHub Pages from the repository root — `.nojekyll` is included so the `assets`
folder is served as-is. Settings → Pages → Source: `Deploy from a branch` → `main` / `/ (root)`.

## License

Screenshots and written content © Aadi Ranpise. The code is free to learn from.
