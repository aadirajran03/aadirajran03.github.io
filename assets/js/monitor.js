/* Traffic monitor runtime */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var NS = 'aadirajran03-portfolio';
  var COUNTER = 'https://abacus.jasoncameron.dev';
  var DAYS = 14;

  /* ---------------------------------------------------------- theme */
  (function theme() {
    var root = document.documentElement;
    var btn = $('#theme');
    var stored = null;
    try { stored = localStorage.getItem('theme'); } catch (e) {}
    var forced = null;
    try { forced = new URLSearchParams(location.search).get('theme'); } catch (e) {}
    root.setAttribute('data-theme', forced === 'light' || forced === 'dark' ? forced
      : stored || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  })();

  function ymd(d) {
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  function dayList(n) {
    var out = [];
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date();
      d.setHours(12, 0, 0, 0);
      d.setDate(d.getDate() - i);
      out.push(ymd(d));
    }
    return out;
  }

  var fmt = function (n) { return n == null ? '–' : String(n); };
  var pretty = function (iso) {
    var p = iso.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short' });
  };

  var state = { site: {}, repo: {}, total: null, generated: null };

  /* ----------------------------------------------------------- fetch */
  function getCounter(key) {
    return fetch(COUNTER + '/get/' + NS + '/' + key)
      .then(function (r) { return r.ok ? r.json() : { value: 0 }; })
      .then(function (j) { return j && typeof j.value === 'number' ? j.value : 0; })
      .catch(function () { return 0; });
  }

  function loadSite(days) {
    return Promise.all(days.map(function (d) {
      return getCounter('site-' + d).then(function (v) { state.site[d] = v; });
    })).then(function () { return getCounter('site-total').then(function (v) { state.total = v; }); });
  }

  function loadRepo() {
    return fetch('data/traffic.json', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (!j) return;
        state.generated = j.updated || null;
        state.repos = j.repos || [];
        state.referrers = j.referrers || [];
        Object.keys(j.days || {}).forEach(function (d) {
          state.repo[d] = j.days[d];
        });
      })
      .catch(function () {});
  }

  /* ----------------------------------------------------------- render */
  function sum(list, pick) {
    return list.reduce(function (a, d) {
      var v = pick(d);
      return a + (typeof v === 'number' ? v : 0);
    }, 0);
  }

  function renderKpis(days) {
    var today = days[days.length - 1];
    var yest = days[days.length - 2];
    var week = days.slice(-7);
    $('#k-today').textContent = fmt(state.site[today]);
    $('#k-yesterday').textContent = fmt(state.site[yest]);
    $('#k-week').textContent = sum(week, function (d) { return state.site[d]; });
    $('#k-total').textContent = fmt(state.total);

    var repoViews = 0, repoUniques = 0;
    days.forEach(function (d) {
      var r = state.repo[d];
      if (r) { repoViews += r.views || 0; repoUniques += r.uniques || 0; }
    });
    $('#k-repo').textContent = repoViews;
    $('#k-unique').textContent = repoUniques;
  }

  function niceMax(max) {
    if (max <= 4) return 4;
    var pow = Math.pow(10, Math.floor(Math.log10(max)));
    var n = max / pow;
    var step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return step * pow;
  }

  function renderChart(days) {
    var host = $('#chart');
    var max = 0;
    days.forEach(function (d) {
      max = Math.max(max, state.site[d] || 0, (state.repo[d] || {}).views || 0);
    });

    if (!max) {
      host.innerHTML = '<div class="chart-empty">No visits recorded yet. Open the portfolio a few times and today\'s bar will appear here.</div>';
      return;
    }

    var axisMax = niceMax(max);
    var W = 720, H = 250, pad = { l: 34, r: 8, t: 16, b: 26 };
    var innerW = W - pad.l - pad.r;
    var innerH = H - pad.t - pad.b;
    var group = innerW / days.length;
    var barW = Math.max(4, group * 0.26);
    var scale = function (v) { return innerH * (v / axisMax); };

    var ticks = 4;
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">';
    svg += '<defs>';
    svg += '<linearGradient id="gSite" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#6366f1"/></linearGradient>';
    svg += '<linearGradient id="gRepo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#0891b2"/></linearGradient>';
    svg += '</defs>';

    for (var t = 0; t <= ticks; t++) {
      var y = pad.t + innerH - (innerH / ticks) * t;
      svg += '<line class="grid-line" x1="' + pad.l + '" y1="' + y + '" x2="' + (W - pad.r) + '" y2="' + y + '"/>';
      var label = (axisMax / ticks) * t;
      svg += '<text class="axis" x="' + (pad.l - 8) + '" y="' + (y + 3) + '" text-anchor="end">' + (label % 1 === 0 ? label : label.toFixed(1)) + '</text>';
    }

    days.forEach(function (d, i) {
      var site = state.site[d] || 0;
      var repo = (state.repo[d] || {}).views || 0;
      var x = pad.l + group * i + group / 2;
      var hs = Math.max(site ? 2 : 0, scale(site));
      var hr = Math.max(repo ? 2 : 0, scale(repo));
      var base = pad.t + innerH;

      svg += '<g class="bar-group">';
      svg += '<title>' + d + ' — ' + site + ' site, ' + repo + ' repo</title>';
      svg += '<rect class="bar bar-site" x="' + (x - barW - 1.5) + '" y="' + (base - hs) + '" width="' + barW + '" height="' + hs + '" rx="2"/>';
      svg += '<rect class="bar bar-repo" x="' + (x + 1.5) + '" y="' + (base - hr) + '" width="' + barW + '" height="' + hr + '" rx="2"/>';
      if (i % 2 === 0 || i === days.length - 1) {
        svg += '<text class="axis" x="' + x + '" y="' + (H - 8) + '" text-anchor="middle">' + pretty(d) + '</text>';
      }
      svg += '</g>';
    });

    svg += '</svg>';
    host.innerHTML = svg;
  }

  function renderTable(days) {
    var rows = days.slice().reverse().map(function (d, i) {
      var r = state.repo[d] || {};
      var site = state.site[d];
      var cls = i === 0 ? ' class="today"' : '';
      return '<tr' + cls + '>'
        + '<td>' + d + (i === 0 ? ' · today' : '') + '</td>'
        + '<td' + (site ? '' : ' class="zero"') + '>' + (site == null ? '–' : site) + '</td>'
        + '<td' + (r.views ? '' : ' class="zero"') + '>' + (r.views == null ? '–' : r.views) + '</td>'
        + '<td' + (r.uniques ? '' : ' class="zero"') + '>' + (r.uniques == null ? '–' : r.uniques) + '</td>'
        + '<td' + (r.clones ? '' : ' class="zero"') + '>' + (r.clones == null ? '–' : r.clones) + '</td>'
        + '</tr>';
    }).join('');
    $('#rows').innerHTML = rows;
  }

  function renderRepos() {
    var host = $('#repo-rows');
    if (!host) return;
    var rows = (state.repos || []).slice(0, 15);
    if (!rows.length) {
      host.innerHTML = '<tr><td colspan="4" class="loading">No repository views recorded yet — GitHub starts counting once a repo is opened from outside.</td></tr>';
      return;
    }
    host.innerHTML = rows.map(function (r) {
      return '<tr>'
        + '<td><a href="' + r.url + '" target="_blank" rel="noopener">' + r.repo + '</a></td>'
        + '<td>' + (r.views || 0) + '</td>'
        + '<td' + (r.uniques ? '' : ' class="zero"') + '>' + (r.uniques || 0) + '</td>'
        + '<td' + (r.clones ? '' : ' class="zero"') + '>' + (r.clones || 0) + '</td>'
        + '</tr>';
    }).join('');
  }

  function renderReferrers() {
    var host = $('#referrers');
    if (!host) return;
    var rows = (state.referrers || []).slice(0, 10);
    if (!rows.length) {
      host.innerHTML = '<li class="empty">No referrers yet. This fills in once someone reaches a repository from a search result, a blog post or a link.</li>';
      return;
    }
    var max = rows.reduce(function (a, r) { return Math.max(a, r.count || 0); }, 1);
    host.innerHTML = rows.map(function (r) {
      var pct = Math.round(((r.count || 0) / max) * 100);
      return '<li><span class="ref-name">' + r.referrer + '</span>'
        + '<span class="ref-bar"><i style="width:' + pct + '%"></i></span>'
        + '<span class="ref-count">' + (r.count || 0) + '</span></li>';
    }).join('');
  }

  function render() {
    var days = dayList(DAYS);
    renderKpis(days);
    renderChart(days);
    renderTable(days);
    renderRepos();
    renderReferrers();
    var stamp = new Date().toLocaleString();
    $('#updated').textContent = 'Updated ' + stamp + (state.generated ? ' · repo snapshot ' + state.generated : '');
  }

  function load() {
    var days = dayList(DAYS);
    return Promise.all([loadSite(days), loadRepo()]).then(render).catch(render);
  }

  $('#refresh').addEventListener('click', function () {
    $('#updated').textContent = 'Refreshing…';
    load();
  });

  load();
})();
