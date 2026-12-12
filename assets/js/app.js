/* Adtiya Ranpise — portfolio runtime */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CATS = [
    { id: 'vision', label: 'AI & Vision' },
    { id: 'web', label: 'Web & Apps' },
    { id: 'game', label: 'Games & Play' },
    { id: 'tool', label: 'Tools & Automation' }
  ];

  /* ---------------------------------------------------------------- theme */
  (function theme() {
    var root = document.documentElement;
    var btn = $('#theme');
    var stored = null;
    try { stored = localStorage.getItem('theme'); } catch (e) {}
    var forced = null;
    try { forced = new URLSearchParams(location.search).get('theme'); } catch (e) {}
    var initial = forced === 'light' || forced === 'dark' ? forced
      : stored || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    root.setAttribute('data-theme', initial);
    btn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  })();

  /* ----------------------------------------------------------------- data */
  var state = [];
  var filter = 'all';
  var query = '';
  var sort = 'recent';

  try {
    var snap = JSON.parse($('#snapshot').textContent);
    state = (snap.projects || []).slice();
    if (snap.generated) {
      var span = $('#sync-time');
      if (span) span.textContent = snap.generated;
    }
  } catch (e) { state = []; }

  var grid = $('#grid');
  var chipsEl = $('#chips');
  var countEl = $('#count');
  var searchEl = $('#q');

  function languageList() {
    var seen = {};
    state.forEach(function (p) { if (p.language) seen[p.language] = (seen[p.language] || 0) + 1; });
    return Object.keys(seen).sort(function (a, b) { return seen[b] - seen[a]; });
  }

  function buildChips() {
    var counts = { all: state.length };
    state.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });
    var html = '<button class="chip' + (filter === 'all' ? ' on' : '') + '" data-filter="all" type="button">All<small>' + counts.all + '</small></button>';
    CATS.forEach(function (c) {
      if (!counts[c.id]) return;
      html += '<button class="chip' + (filter === c.id ? ' on' : '') + '" data-filter="' + c.id + '" type="button">'
        + c.label + '<small>' + counts[c.id] + '</small></button>';
    });
    chipsEl.innerHTML = html;

    if (!$('#sort')) {
      var sel = document.createElement('select');
      sel.id = 'sort';
      sel.className = 'chip';
      sel.setAttribute('aria-label', 'Sort projects');
      sel.innerHTML = '<option value="recent">Newest first</option><option value="name">A–Z</option>';
      sel.addEventListener('change', function () { sort = sel.value; render(); });
      countEl.parentNode.insertBefore(sel, countEl);
    }
  }

  function matches(p) {
    if (filter !== 'all' && p.category !== filter) return false;
    if (!query) return true;
    return (p.search || '').indexOf(query) !== -1;
  }

  function render(animate) {
    var list = state.filter(matches).sort(function (a, b) {
      if (sort === 'name') return a.title.localeCompare(b.title);
      return String(b.pushed || '').localeCompare(String(a.pushed || ''));
    });

    grid.innerHTML = list.length
      ? list.map(function (p) { return cardHtml(p); }).join('')
      : '<div class="empty">No projects match “' + query.replace(/</g, '&lt;') + '”. Try a different keyword.</div>';

    countEl.textContent = 'Showing ' + list.length + ' of ' + state.length;
    buildChips();

    var cards = $$('.card', grid);
    if (reduceMotion || !animate) {
      cards.forEach(function (c) { c.classList.add('in'); });
      return;
    }
    cards.forEach(function (c, i) {
      c.style.transitionDelay = Math.min(i, 12) * 28 + 'ms';
      requestAnimationFrame(function () { c.classList.add('in'); });
    });
  }

  /* ------------------------------------------------------------ filtering */
  var searchTimer;
  searchEl.addEventListener('input', function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      query = searchEl.value.trim().toLowerCase();
      syncUrl();
      render(true);
    }, 90);
  });

  chipsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-filter]');
    if (!btn) return;
    filter = btn.getAttribute('data-filter');
    syncUrl();
    render(true);
  });

  function syncUrl() {
    try {
      var params = new URLSearchParams();
      if (query) params.set('q', query);
      if (filter !== 'all') params.set('f', filter);
      var next = params.toString();
      history.replaceState(null, '', next ? '?' + next : location.pathname);
    } catch (e) {}
  }

  function readUrl() {
    try {
      var params = new URLSearchParams(location.search);
      var q = params.get('q');
      var f = params.get('f');
      if (q) { query = q.toLowerCase(); searchEl.value = q; }
      if (f && CATS.some(function (c) { return c.id === f; })) filter = f;
    } catch (e) {}
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== searchEl) {
      e.preventDefault();
      searchEl.focus();
      document.getElementById('projects').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
    if (e.key === 'Escape' && document.activeElement === searchEl) {
      searchEl.value = '';
      query = '';
      render(true);
    }
  });

  /* ---------------------------------------------------------------- synth */
  function openProject(id) {
    var p = state.filter(function (x) { return x.id === id; })[0];
    if (p) window.open(p.url, '_blank', 'noopener');
  }

  /* ------------------------------------------------------------ hero bits */
  function typed() {
    var el = $('#typed');
    if (!el) return;
    var roles = [
      'Computer vision with OpenCV',
      'Flask services & REST APIs',
      'React Native apps',
      'p5.js games & generative art',
      'Applied machine learning'
    ];
    if (reduceMotion) { el.textContent = roles[0]; return; }
    var r = 0, i = 0, deleting = false;
    (function tick() {
      var word = roles[r];
      el.textContent = word.slice(0, i);
      if (!deleting) {
        if (i < word.length) { i++; setTimeout(tick, 42); }
        else { deleting = true; setTimeout(tick, 1700); }
      } else {
        if (i > 0) { i--; setTimeout(tick, 22); }
        else { deleting = false; r = (r + 1) % roles.length; setTimeout(tick, 260); }
      }
    })();
  }

  function terminal() {
    var body = $('#term-body');
    if (!body) return;
    var langs = languageList();
    var lines = [
      '<span class="k">GET</span> /users/aadirajran03/repos',
      '<span class="s">200 OK</span> · <span class="n">' + state.length + '</span> repos · <span class="n">' + langs.length + '</span> languages',
      '<span class="s">→</span> ' + langs.slice(0, 3).join(' · ').toLowerCase(),
      '<span class="s">✓</span> portfolio rendered'
    ];
    if (reduceMotion) { body.innerHTML = lines.join('\n'); return; }
    body.innerHTML = '';
    var li = 0;
    (function next() {
      if (li >= lines.length) return;
      body.innerHTML += (li ? '\n' : '') + lines[li];
      li++;
      setTimeout(next, 260);
    })();
  }

  function marquees() {
    var a = ['Python', 'OpenCV', 'Flask', 'JavaScript', 'React Native', 'p5.js', 'NumPy', 'Pandas', 'SQLite', 'HTML', 'CSS', 'Git'];
    var b = ['computer vision', 'machine learning', 'rest apis', 'game loops', 'data pipelines', 'ui motion', 'hackathons'];
    var fill = function (el, words) {
      var set = words.map(function (w) { return '<span>' + w + '</span>'; }).join('');
      el.innerHTML = set + set;
    };
    if ($('#mq1')) fill($('#mq1'), a);
    if ($('#mq2')) fill($('#mq2'), b);
  }

  function skills() {
    var el = $('#skills');
    if (!el) return;
    var items = languageList().concat(['OpenCV', 'NumPy', 'Flask', 'Flask-SQLAlchemy', 'p5.js', 'Git', 'REST APIs', 'ML basics']);
    var seen = {};
    el.innerHTML = items.filter(function (x) {
      if (seen[x]) return false;
      seen[x] = 1;
      return true;
    }).map(function (x) { return '<span class="skill"><i aria-hidden="true"></i>' + x + '</span>'; }).join('');
  }

  /* -------------------------------------------------------------- motion */
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('shown'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('[data-reveal]').forEach(function (el) { io.observe(el); });
  } else {
    $$('[data-reveal]').forEach(function (el) { el.classList.add('shown'); });
  }

  (function counters() {
    var nodes = $$('[data-count]');
    if (!nodes.length) return;
    var run = function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      if (reduceMotion) { el.textContent = target; return; }
      var start = performance.now();
      (function step(now) {
        var t = Math.min((now - start) / 1100, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(step);
      })(start);
    };
    if ('IntersectionObserver' in window) {
      var co = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { run(e.target); co.unobserve(e.target); } });
      }, { threshold: 0.6 });
      nodes.forEach(function (n) { co.observe(n); });
    } else { nodes.forEach(run); }
  })();

  (function nav() {
    var bar = $('#progress');
    var nav = $('#nav');
    var links = $$('.nav-links a');
    var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
    var onScroll = function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
      nav.classList.toggle('stuck', h.scrollTop > 24);
      var idx = -1;
      sections.forEach(function (s, i) {
        if (s && s.getBoundingClientRect().top <= window.innerHeight * 0.42) idx = i;
      });
      links.forEach(function (a, i) { a.classList.toggle('active', i === idx); });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  })();

  if (!reduceMotion) {
    document.addEventListener('pointermove', function (e) {
      var card = e.target.closest ? e.target.closest('.card, .feat') : null;
      if (!card) return;
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  /* --------------------------------------------------------------- toast */
  var toastEl = $('#toast');
  var toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2400);
  }

  var copyBtn = $('#copy-email');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = 'aadirajran03@gmail.com';
      var done = function () { toast('Email copied — aadirajran03@gmail.com'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done, function () { toast(email); });
      } else { toast(email); }
    });
  }

  var yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* -------------------------------------------------------- live sync */
  function fromRepo(repo) {
    var raw = repo.name;
    var title = raw
      .replace(/^(PRO|PROC)[-_\s]*C?[-_\s]*\d+[-_\s]*/i, '')
      .replace(/[-_]+/g, ' ')
      .trim();
    if (!title) title = raw;
    title = title.charAt(0).toUpperCase() + title.slice(1);
    var lang = repo.language || '';
    var cat = /python|jupyter/i.test(lang) ? 'vision'
      : /html|css/i.test(lang) ? 'web' : 'game';
    return {
      id: raw.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      repo: raw,
      code: raw.replace(/-/g, '').slice(0, 10).toUpperCase(),
      title: title,
      blurb: 'Newly pushed to GitHub — no summary written yet.',
      category: cat,
      tags: lang ? [lang] : [],
      language: lang || 'Code',
      stars: repo.stargazers_count || 0,
      pushed: String(repo.pushed_at || '').slice(0, 10),
      updated: 'updated ' + String(repo.pushed_at || '').slice(0, 7),
      url: repo.html_url,
      search: (raw + ' ' + title + ' ' + lang).toLowerCase()
    };
  }

  function liveSync() {
    if (!window.fetch || location.protocol === 'file:') return;
    var cached = null;
    try {
      cached = sessionStorage.getItem('gh-repos');
      var stamp = sessionStorage.getItem('gh-repos-at');
      if (cached && stamp && Date.now() - Number(stamp) < 5 * 60 * 1000) {
        applyRepos(JSON.parse(cached), true);
        return;
      }
    } catch (e) {}

    fetch('https://api.github.com/users/aadirajran03/repos?per_page=100&sort=pushed', {
      headers: { Accept: 'application/vnd.github+json' }
    }).then(function (r) {
      if (!r.ok) throw new Error('status ' + r.status);
      return r.json();
    }).then(function (repos) {
      try {
        sessionStorage.setItem('gh-repos', JSON.stringify(repos));
        sessionStorage.setItem('gh-repos-at', String(Date.now()));
      } catch (e) {}
      applyRepos(repos, false);
    }).catch(function () {
      var body = $('#term-body');
      if (body) body.innerHTML += '\n<span class="s">!</span> live sync unavailable · showing cached build';
    });
  }

  function applyRepos(repos, fromCache) {
    if (!repos || !repos.length) return;
    repos = repos.filter(function (r) { return !r.fork && r.size > 0; });
    var byName = {};
    repos.forEach(function (r) { byName[r.name] = r; });
    var added = 0;

    state.forEach(function (p) {
      var r = byName[p.repo];
      if (!r) return;
      if (typeof r.stargazers_count === 'number') p.stars = r.stargazers_count;
      if (r.language && !p.languageLocked) p.language = r.language;
      if (r.pushed_at) p.pushed = String(r.pushed_at).slice(0, 10);
      if (r.pushed_at && !p.updatedLocked) p.updated = 'updated ' + String(r.pushed_at).slice(0, 7);
    });

    repos.forEach(function (r) {
      if (r.fork || !r.size) return;
      var exists = state.some(function (p) { return p.repo === r.name; });
      if (!exists) {
        state.push(fromRepo(r));
        added++;
      }
    });

    render(!fromCache);
    terminal();
    skills();
    $$('[data-count]').forEach(function (el, i) {
      if (i === 0) el.textContent = state.length;
    });
    if (added) toast(added + ' new ' + (added === 1 ? 'repository' : 'repositories') + ' added from GitHub');
  }


  /* ------------------------------------------------- site visit beacon */
  /* One integer per browser per day, no cookies, no identifiers. If the
     counter service is unreachable the page behaves exactly as before. */
  function countVisit() {
    var base = 'https://abacus.jasoncameron.dev/hit/aadirajran03-portfolio/';
    try {
      var now = new Date();
      var stamp = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
      if (localStorage.getItem('pv-day') === stamp) return;
      localStorage.setItem('pv-day', stamp);
      if (!window.fetch) return;
      fetch(base + 'site-' + stamp, { mode: 'cors', credentials: 'omit' }).catch(function () {});
      fetch(base + 'site-total', { mode: 'cors', credentials: 'omit' }).catch(function () {});
    } catch (e) {}
  }

  /* ------------------------------------------------------------- boot */
  readUrl();
  render(false);
  typed();
  terminal();
  marquees();
  skills();
  liveSync();
  countVisit();
})();
