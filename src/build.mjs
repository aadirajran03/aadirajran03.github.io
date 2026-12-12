#!/usr/bin/env node
/**
 * Static-site build: merges the GitHub snapshot with curated copy,
 * renders index.html (crawlable markup), sitemap.xml and robots.txt.
 *
 *   node src/build.mjs [siteUrl]
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_URL = (process.argv[2] || process.env.SITE_URL || 'https://aadirajran03.github.io/').replace(/\/?$/, '/');
const OWNER = 'aadirajran03';
const DISPLAY_NAME = 'Aadi Ranpise';

const repos = JSON.parse(readFileSync(join(root, 'src/repos.snapshot.json'), 'utf8'));
const curatedRaw = JSON.parse(readFileSync(join(root, 'src/curated.json'), 'utf8'));

const curated = {};
for (const [k, v] of Object.entries(curatedRaw)) curated[k.toLowerCase()] = v;

// shared renderer, so the browser and the build emit identical cards
const renderSrc = readFileSync(join(root, 'assets/js/render.js'), 'utf8');
const { cardHtml, LANG_COLORS, GLYPHS } = new Function(renderSrc + '\nreturn { cardHtml, LANG_COLORS, GLYPHS };')();

const slug = (name) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const shotsDir = join(root, 'assets/img/shots');
const shotFiles = existsSync(shotsDir) ? new Set(readdirSync(shotsDir)) : new Set();

const AUTO_CAT = (lang) =>
  /python|jupyter/i.test(lang || '') ? 'vision'
    : /html|css/i.test(lang || '') ? 'web'
      : 'game';

function humanTitle(name) {
  return name
    .replace(/^PRO-?C[-_\s]*/i, '')
    .replace(/[-_]+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const SKIP = new Set(['c37rv_speedracer_referencecode']);

const projects = repos
  .filter((r) => !r.fork && !SKIP.has(r.name.toLowerCase()) && r.size > 0)
  .map((r) => {
    const c = curated[r.name.toLowerCase()] || {};
    const s = slug(r.name);
    const shotName = [...shotFiles].find((f) => f.replace(/\.(png|jpe?g|webp)$/i, '') === s);
    const lang = r.language || 'Code';
    const title = c.title || humanTitle(r.name);
    const blurb = c.blurb || 'Repository on GitHub — read the code for the details.';
    const tags = c.tags || (r.language ? [r.language] : []);
    const pushed = String(r.pushed_at || '').slice(0, 10);
    return {
      id: s,
      repo: r.name,
      code: r.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 9).toUpperCase(),
      title,
      blurb,
      category: c.category || AUTO_CAT(r.language),
      tags,
      featured: Boolean(c.featured),
      poster: c.poster || null,
      language: lang,
      stars: r.stargazers_count || 0,
      pushed,
      updated: pushed ? 'updated ' + pushed.slice(0, 7) : '',
      url: `https://github.com/${OWNER}/${r.name}`,
      shot: shotName ? `assets/img/shots/${shotName}` : null,
      search: [r.name, title, blurb, lang, tags.join(' '), c.category || ''].join(' ').toLowerCase()
    };
  })
  .sort((a, b) => b.pushed.localeCompare(a.pushed));

const languages = [...new Set(projects.map((p) => p.language))].filter(Boolean);
const years = new Date().getFullYear() - 2021;

/* ---------------------------------------------------------- poster art */
/* Hand-drawn SVG posters for featured projects that have no UI to shoot. */
const POSTERS = {
  records: `<svg class="poster" viewBox="0 0 800 500" role="img" aria-label="Illustration: land parcels being validated">
    <defs>
      <linearGradient id="pr-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0c1024"/><stop offset="1" stop-color="#05060c"/></linearGradient>
      <linearGradient id="pr-a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6" stop-opacity=".85"/><stop offset="1" stop-color="#22d3ee" stop-opacity=".55"/></linearGradient>
      <radialGradient id="pr-glow"><stop offset="0" stop-color="#8b5cf6" stop-opacity=".5"/><stop offset="1" stop-color="#8b5cf6" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="800" height="500" fill="url(#pr-bg)"/>
    <circle cx="640" cy="90" r="220" fill="url(#pr-glow)"/>
    <g stroke="#8b5cf6" stroke-opacity=".18" stroke-width="1">
      <path d="M0 125h800M0 250h800M0 375h800M160 0v500M320 0v500M480 0v500M640 0v500"/>
    </g>
    <g fill="none" stroke="url(#pr-a)" stroke-width="2" stroke-linejoin="round">
      <path d="M110 150h190v120H110z" stroke-dasharray="6 6"/>
      <path d="M340 130h230v150H340z"/>
      <path d="M150 310h210v110H150z" stroke-opacity=".55"/>
      <path d="M400 320h170v100H400z" stroke-opacity=".4" stroke-dasharray="6 6"/>
    </g>
    <g fill="#a78bfa" opacity=".9">
      <circle cx="110" cy="150" r="4"/><circle cx="300" cy="270" r="4"/><circle cx="570" cy="130" r="4"/>
    </g>
    <g transform="translate(430 350)">
      <circle r="44" fill="#0b1220" stroke="#22d3ee" stroke-width="2"/>
      <path d="m-16 2 12 12 22-26" fill="none" stroke="#22d3ee" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <g font-family="JetBrains Mono, monospace" font-size="13" fill="#94a3b8" opacity=".8">
      <text x="40" y="60">PARCEL/VALIDATE</text>
      <text x="40" y="460" opacity=".6">record_id · owner · boundary · status</text>
    </g>
  </svg>`,
  leads: `<svg class="poster" viewBox="0 0 800 500" role="img" aria-label="Illustration: ranked lead scores">
    <defs>
      <linearGradient id="pl-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a1020"/><stop offset="1" stop-color="#05060c"/></linearGradient>
      <linearGradient id="pl-bar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6366f1" stop-opacity=".25"/><stop offset="1" stop-color="#22d3ee"/></linearGradient>
      <radialGradient id="pl-glow"><stop offset="0" stop-color="#22d3ee" stop-opacity=".38"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="800" height="500" fill="url(#pl-bg)"/>
    <circle cx="150" cy="420" r="230" fill="url(#pl-glow)"/>
    <g stroke="#1e293b" stroke-width="1"><path d="M120 400h620M120 300h620M120 200h620M120 100h620"/></g>
    <g rx="6">
      <rect x="120" y="352" width="560" height="30" rx="15" fill="url(#pl-bar)"/>
      <rect x="120" y="292" width="470" height="30" rx="15" fill="url(#pl-bar)" opacity=".82"/>
      <rect x="120" y="232" width="360" height="30" rx="15" fill="url(#pl-bar)" opacity=".66"/>
      <rect x="120" y="172" width="240" height="30" rx="15" fill="url(#pl-bar)" opacity=".5"/>
      <rect x="120" y="112" width="140" height="30" rx="15" fill="url(#pl-bar)" opacity=".36"/>
    </g>
    <g fill="#f8fafc" font-family="JetBrains Mono, monospace" font-size="14">
      <text x="700" y="372">92</text><text x="610" y="312">84</text><text x="500" y="252">71</text>
      <text x="380" y="192">58</text><text x="280" y="132">39</text>
    </g>
    <g font-family="JetBrains Mono, monospace" font-size="12" fill="#94a3b8" opacity=".75">
      <text x="120" y="80">lead_score_rank</text>
      <text x="120" y="450">intent · recency · engagement · fit</text>
    </g>
  </svg>`,
  rings: `<svg class="poster" viewBox="0 0 800 500" role="img" aria-label="Illustration: voice assistant listening">
    <defs>
      <linearGradient id="pj-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#120a24"/><stop offset="1" stop-color="#05060c"/></linearGradient>
      <linearGradient id="pj-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#22d3ee"/></linearGradient>
      <radialGradient id="pj-core"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#4c1d95"/></radialGradient>
    </defs>
    <rect width="800" height="500" fill="url(#pj-bg)"/>
    <g transform="translate(400 250)" fill="none" stroke="url(#pj-ring)">
      <circle r="210" stroke-opacity=".14" class="ring r1"/>
      <circle r="160" stroke-opacity=".22" class="ring r2"/>
      <circle r="115" stroke-opacity=".34" class="ring r3"/>
      <circle r="72" stroke-opacity=".5" class="ring r4"/>
    </g>
    <g transform="translate(400 250)">
      <circle r="42" fill="url(#pj-core)"/>
      <rect x="-9" y="-20" width="18" height="26" rx="9" fill="#0b0716"/>
      <path d="M-16 2a16 16 0 0 0 32 0M0 18v10" stroke="#0b0716" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g>
    <path d="M180 250h-40M180 220l-30-12M180 280l-30 12M620 250h40M620 220l30-12M620 280l30 12"
          stroke="#22d3ee" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
    <g font-family="JetBrains Mono, monospace" font-size="12" fill="#94a3b8" opacity=".8">
      <text x="40" y="60">listening…</text>
      <text x="40" y="460">voice · intent · action · response</text>
    </g>
  </svg>`,
  track: `<svg class="poster" viewBox="0 0 800 500" role="img" aria-label="Illustration: object detection and tracking">
    <defs>
      <linearGradient id="pt-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#04121a"/><stop offset="1" stop-color="#05060c"/></linearGradient>
      <radialGradient id="pt-glow"><stop offset="0" stop-color="#22d3ee" stop-opacity=".35"/><stop offset="1" stop-color="#22d3ee" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="800" height="500" fill="url(#pt-bg)"/>
    <circle cx="560" cy="200" r="240" fill="url(#pt-glow)"/>
    <g stroke="#0e7490" stroke-opacity=".35" stroke-width="1">
      <path d="M0 100h800M0 200h800M0 300h800M0 400h800M100 0v500M200 0v500M300 0v500M400 0v500M500 0v500M600 0v500M700 0v500"/>
    </g>
    <path d="M120 400 C 260 380, 300 250, 430 240 S 640 180, 700 120" fill="none" stroke="#22d3ee" stroke-opacity=".45" stroke-width="2" stroke-dasharray="4 8"/>
    <g stroke="#22d3ee" stroke-width="3" fill="none">
      <path d="M150 360h-24v40M110 360h24M110 400h24M110 360v40" opacity=".5"/>
      <g transform="translate(300 232)">
        <rect width="200" height="150" rx="4"/>
        <path d="M0 18V0h18M182 0h18v18M200 132v18h-18M18 150H0v-18" stroke-width="5"/>
      </g>
    </g>
    <g fill="#22d3ee" opacity=".85"><circle cx="196" cy="380" r="5"/><circle cx="330" cy="300" r="5"/><circle cx="470" cy="262" r="5"/><circle cx="600" cy="200" r="5"/></g>
    <g font-family="JetBrains Mono, monospace" font-size="12" fill="#7dd3fc" opacity=".9">
      <text x="310" y="258">id:04</text><text x="310" y="276" opacity=".65">conf 0.94</text>
    </g>
    <g font-family="JetBrains Mono, monospace" font-size="12" fill="#94a3b8" opacity=".75">
      <text x="40" y="60">frame 0412 / tracking</text>
      <text x="40" y="460">detect · associate · draw · follow</text>
    </g>
  </svg>`
};

/* ------------------------------------------------------------- featured */
function featureHtml(p) {
  const dot = LANG_COLORS[p.language] || '#8b5cf6';
  const media = p.shot
    ? `<img src="${p.shot}" alt="${p.title} — project screenshot" loading="lazy" decoding="async" width="1440" height="900" />`
    : `<div class="feat-poster">${POSTERS[p.poster] || ''}</div>`;
  const tags = p.tags.map((t) => `<span class="tag">${t}</span>`).join('');
  return `<article class="feat" data-reveal>
  <div class="feat-media">
    <div class="browser"><b></b><b></b><b></b><u>github.com/${OWNER}/${p.repo}</u></div>
    ${media}
  </div>
  <div class="feat-body">
    <span class="tag" style="--dot:${dot}">${p.language}</span>
    <h3>${p.title}</h3>
    <p>${p.blurb}</p>
    <div class="tags">${tags}</div>
    <div class="feat-links">
      <a class="link-arrow" href="${p.url}" target="_blank" rel="noopener">Read the code
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>
      </a>
    </div>
  </div>
</article>`;
}

const marquee = (words) => words.map((w) => `<span>${w}</span>`).join('') + words.map((w) => `<span>${w}</span>`).join('');
const MQ1 = marquee(['Python', 'OpenCV', 'Flask', 'JavaScript', 'React Native', 'p5.js', 'NumPy', 'SQLite', 'HTML', 'CSS', 'Git', 'TensorFlow']);
const MQ2 = marquee(['computer vision', 'machine learning', 'rest apis', 'game loops', 'data pipelines', 'ui motion', 'hackathons']);

const featured = projects.filter((p) => p.featured).slice(0, 4);
const featuredHtml = featured.map(featureHtml).join('\n');

/* ---------------------------------------------------------------- output */
const snapshot = {
  generated: new Date().toISOString().slice(0, 10),
  projects: projects.map(({ featured, ...rest }) => rest)
};

const title = `${DISPLAY_NAME} — Developer Portfolio | Python, Computer Vision & Web`;
const desc = `${DISPLAY_NAME} (aadirajran03) builds computer-vision tools in Python, Flask services, React Native apps and p5.js games. Explore ${projects.length} live GitHub projects with search, filters and screenshots.`;

const jsonld = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      '@id': SITE_URL + '#person',
      name: DISPLAY_NAME,
      alternateName: ['aadirajran03', 'Adtiya Ranpise'],
      url: SITE_URL,
      image: SITE_URL + 'assets/img/avatar.jpg',
      email: 'mailto:aadirajran03@gmail.com',
      jobTitle: 'Software Developer',
      knowsAbout: ['Python', 'Computer Vision', 'OpenCV', 'Flask', 'JavaScript', 'React Native', 'Machine Learning', 'p5.js'],
      sameAs: [`https://github.com/${OWNER}`]
    },
    {
      '@type': 'WebSite',
      '@id': SITE_URL + '#website',
      url: SITE_URL,
      name: `${DISPLAY_NAME} — Portfolio`,
      description: desc,
      inLanguage: 'en',
      publisher: { '@id': SITE_URL + '#person' }
    },
    {
      '@type': 'CollectionPage',
      '@id': SITE_URL + '#projects',
      name: `${DISPLAY_NAME} — Projects`,
      isPartOf: { '@id': SITE_URL + '#website' },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: projects.length,
        itemListElement: projects.slice(0, 20).map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.title,
          description: p.blurb,
          url: p.url
        }))
      }
    }
  ]
}, null, 2);

const html = readFileSync(join(root, 'src/index.template.html'), 'utf8')
  .replaceAll('__TITLE__', title)
  .replaceAll('__DESC__', desc)
  .replaceAll('__URL__', SITE_URL)
  .replaceAll('__OG__', SITE_URL + 'assets/img/og.png')
  .replaceAll('__TOTAL__', String(projects.length))
  .replaceAll('__LANGS__', String(languages.length))
  .replaceAll('__YEARS__', String(years))
  .replace('__JSONLD__', jsonld)
  .replace('__MQ1__', MQ1)
  .replace('__MQ2__', MQ2)
  .replace('__FEATURED__', featuredHtml)
  .replace('__GRID__', projects.map(cardHtml).join('\n'))
  .replace('__SNAPSHOT__', JSON.stringify(snapshot));

writeFileSync(join(root, 'index.html'), html);

/* ------------------------------------------------------- traffic monitor */
const monitorUrl = SITE_URL + 'monitor.html';
const monitorTitle = `Traffic & analytics — ${DISPLAY_NAME}`;
const monitorDesc = `Live visitor numbers for ${DISPLAY_NAME}: daily site visits, GitHub repository views and unique visitors, clones and top referrers, updated from GitHub's traffic API.`;
const monitorJsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': monitorUrl,
      url: monitorUrl,
      name: monitorTitle,
      description: monitorDesc,
      inLanguage: 'en',
      isPartOf: { '@id': SITE_URL + '#website' },
      about: { '@id': SITE_URL + '#person' },
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Portfolio', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Traffic', item: monitorUrl }
        ]
      }
    }
  ]
}, null, 2);

const monitorHtml = readFileSync(join(root, 'src/monitor.html'), 'utf8')
  .replaceAll('__TITLE__', monitorTitle)
  .replaceAll('__DESC__', monitorDesc)
  .replaceAll('__URL__', monitorUrl)
  .replaceAll('__OG__', SITE_URL + 'assets/img/og.png')
  .replace('__JSONLD__', monitorJsonLd);
writeFileSync(join(root, 'monitor.html'), monitorHtml);

writeFileSync(join(root, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);
const today = new Date().toISOString().slice(0, 10);
writeFileSync(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>
  <url><loc>${monitorUrl}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>0.6</priority></url>
</urlset>
`);
writeFileSync(join(root, '.nojekyll'), '');

console.log(`built index.html — ${projects.length} projects, ${languages.length} languages, ${featured.length} featured`);
console.log(`screenshots in use: ${projects.filter((p) => p.shot).length}`);
