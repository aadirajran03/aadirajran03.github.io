/* Shared card renderer — used by the build step and the browser. */
var LANG_COLORS = {
  Python: '#3776ab', JavaScript: '#f1e05a', HTML: '#e34c26', CSS: '#563d7c',
  TypeScript: '#3178c6', Java: '#b07219', 'C++': '#f34b7d', Jupyter: '#da5b0b',
  Shell: '#89e051', Dart: '#00b4ab', Kotlin: '#a97bff', 'C#': '#178600',
  Ruby: '#701516', Go: '#00add8', Swift: '#f05138'
};

var GLYPHS = {
  vision: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3.1"/>',
  web: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9.2h18"/><path d="M6.6 6.6h.01M9.2 6.6h.01"/>',
  game: '<path d="M7 9.5h10a4.8 4.8 0 0 1 4.7 5.7l-.5 2.1a2.3 2.3 0 0 1-4.1.9L15.6 16h-7.2l-1.5 2.2a2.3 2.3 0 0 1-4.1-.9l-.5-2.1A4.8 4.8 0 0 1 7 9.5Z"/><path d="M8.2 12v2.2M7.1 13.1h2.2M15.6 12.4h.01M17.3 14h.01"/>',
  tool: '<rect x="3" y="4" width="18" height="16" rx="3.2"/><path d="m7.2 9.8 2.6 2.2-2.6 2.2M12.8 14.4h4.2"/>'
};

function escapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function hashOf(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/* Deterministic mini-poster so every project without a screenshot still gets
   distinct artwork: a data skyline, a cut ring and a category glyph. */
function coverArt(p) {
  var dot = LANG_COLORS[p.language] || '#8b5cf6';
  var h = hashOf(p.id || p.title || 'x');
  var glyph = GLYPHS[p.category] || GLYPHS.tool;
  var bars = '';
  for (var i = 0; i < 11; i++) {
    var w = 9 + ((h >>> (i * 2 + 1)) % 22);
    var x = 14 + i * 27;
    var bh = 26 + ((h >>> (i + 3)) % 104);
    var op = 0.05 + (((h >>> i) % 7) / 70);
    bars += '<rect x="' + x + '" y="' + (180 - bh) + '" width="' + w + '" height="' + bh + '" rx="3" opacity="' + op.toFixed(3) + '"/>';
  }
  var ringR = 52 + (h % 34);
  return '<div class="cover-art" style="--c:' + dot + '">'
    + '<svg class="art-deco" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
    + '<g fill="currentColor">' + bars + '</g>'
    + '<circle cx="' + (250 + (h % 40)) + '" cy="' + (28 + (h % 30)) + '" r="' + ringR + '" fill="none" stroke="currentColor" stroke-width="1" opacity="0.22"/>'
    + '<circle cx="' + (250 + (h % 40)) + '" cy="' + (28 + (h % 30)) + '" r="' + (ringR - 16) + '" fill="none" stroke="currentColor" stroke-width="1" opacity="0.14"/>'
    + '<path d="M0 ' + (150 + (h % 12)) + ' H320" stroke="currentColor" stroke-width="1" opacity="0.18"/>'
    + '</svg>'
    + '<svg class="glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + glyph + '</svg>'
    + '<span class="art-code" aria-hidden="true">' + escapeHtml(p.code || '') + '</span>'
    + '</div>';
}

function cardHtml(p) {
  var lang = p.language || 'Code';
  var dot = LANG_COLORS[p.language] || '#8b5cf6';
  var cover = p.shot
    ? '<img src="' + escapeHtml(p.shot) + '" alt="Screenshot of the ' + escapeHtml(p.title) + ' project" loading="lazy" decoding="async" width="1280" height="720" />'
    : coverArt(p);
  var badges = '<span class="card-badge">' + escapeHtml(lang) + '</span>';
  var tags = (p.tags || []).slice(0, 3).map(function (t) {
    return '<span class="tag">' + escapeHtml(t) + '</span>';
  }).join('');
  var meta = '<span class="lang" style="--dot:' + dot + '"><i aria-hidden="true"></i>' + escapeHtml(lang) + '</span>'
    + (p.updated ? '<span>' + escapeHtml(p.updated) + '</span>' : '')
    + (p.stars ? '<span class="sep">★ ' + p.stars + '</span>' : '');

  return '<article class="card" data-id="' + escapeHtml(p.id) + '" data-cat="' + escapeHtml(p.category) + '"'
    + ' data-lang="' + escapeHtml(lang) + '" data-search="' + escapeHtml(p.search) + '"'
    + ' data-updated="' + escapeHtml(p.pushed || '') + '">'
    + '<div class="card-cover">' + cover + badges + '</div>'
    + '<div class="card-body">'
    + '<h3 class="card-title">' + escapeHtml(p.title) + '</h3>'
    + '<p class="card-desc">' + escapeHtml(p.blurb) + '</p>'
    + (tags ? '<div class="tags">' + tags + '</div>' : '')
    + '<div class="card-meta">' + meta + '</div>'
    + '</div>'
    + '<a class="card-link" href="' + escapeHtml(p.url) + '" target="_blank" rel="noopener"'
    + ' aria-label="' + escapeHtml(p.title) + ' on GitHub"></a>'
    + '</article>';
}
