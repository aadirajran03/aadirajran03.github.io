# Aadi Ranpise — portfolio

A single-page, animated portfolio for **Aadi Ranpise** ([@aadirajran03](https://github.com/aadirajran03)).
Every project card is real: titles and copy live in `src/curated.json`, while the
page also pulls the live repository list from the GitHub API on each visit, so new
pushes appear without a rebuild.

**Live site:** https://aadirajran03.github.io/

## What's inside

| Path | Purpose |
| --- | --- |
| `index.html` | Generated page — crawlable markup with every project rendered server-side |
| `assets/css/app.css` | Design system, layout, animation (from `src/styles.css`) |
| `assets/js/app.js` | Runtime: theme, typing, counters, reveal, search/filter, live GitHub sync |
| `assets/js/render.js` | Card renderer shared by the build step and the browser |
| `assets/img/shots/` | Real screenshots captured from the projects themselves |
| `assets/img/og.png` | 1200×630 social preview |
| `src/build.mjs` | Build: snapshot + curated copy → `index.html`, `sitemap.xml`, `robots.txt` |
| `src/curated.json` | Hand-written titles, summaries, tags and categories per repo |
| `src/repos.snapshot.json` | GitHub repository snapshot used at build time |
| `src/shots.mjs` | Headless-Chrome screenshot capture for repos with an `index.html` |
| `src/mobile.mjs` | 390px CDP emulation check for layout overflow |

## Build

```bash
node src/build.mjs                  # regenerate index.html, sitemap, robots
node src/build.mjs https://example.com/   # ...with a different canonical URL
```

No dependencies, no bundler. Refresh the GitHub snapshot with:

```bash
curl -s "https://api.github.com/users/aadirajran03/repos?per_page=100&sort=pushed" \
  -o src/repos.snapshot.json && node src/build.mjs
```

## Search visibility

The page ships `robots.txt`, `sitemap.xml`, canonical + Open Graph tags and
JSON-LD (`Person`, `WebSite`, `CollectionPage` with an `ItemList` of projects), and
every project card exists in the HTML before JavaScript runs. Submit
`https://aadirajran03.github.io/sitemap.xml` in Google Search Console to get indexed
under searches for the name.

## Deploy

GitHub Pages from the repository root (`.nojekyll` included): Settings → Pages →
Source `Deploy from a branch` → `main` / `/ (root)`.

## License

Content and screenshots © Aadi Ranpise. Code is free to learn from.
