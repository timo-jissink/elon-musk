// Short | Full reading mode and reading weights. Session only (sessionStorage), no user data.
(() => {
  const root = document.documentElement;
  const NL = (root.lang || '').toLowerCase().startsWith('nl');
  const L = NL
    ? { full: ' · volledig', one: 'Een stuk verderop is voor je geopend', many: n => n + ' stukken verderop zijn voor je geopend', min: n => '+' + n + ' min', read: n => n + ' min' }
    : { full: ' · Full', one: 'A later fold opened below', many: n => n + ' later folds opened below', min: n => '+' + n + ' min', read: n => n + ' min' };
  const KEY = 'sf-mode';
  const WPM = 200;
  const words = el => (el.textContent.trim().match(/\S+/g) || []).length;
  const mins = n => Math.max(1, Math.ceil(n / WPM));

  // ---- what Short keeps (Critiquito's selection) ----
  const DROP = ['energy', 'neuralink', 'the-boring-company', 'openai-and-xai', 'grok-bot', 'the-human-side', 'contested-stories', 'free-speech-vs-cancel-culture', 'where-he-falls-short'];
  const KEEP = {
    'attention': 'h2, p.inshort, figure.chart-fig',
    'one-trait-two-sides': 'h2, p, .sf-only, details.sources',
    'tesla-and-the-ev-push': 'h2, p.inshort, dl.rows, details.sources',
    'spacex': 'h2, p.inshort, figure.chart-fig:not(.diagram), .sf-only, details.sources',
    'starlink': 'h2, p.inshort, dl.rows, #starlink-in-ukraine, details.sources'
  };
  const cut = el => el.classList.add('sf-cut');
  DROP.forEach(id => { const s = document.getElementById(id); if (s) cut(s); });
  Object.entries(KEEP).forEach(([id, sel]) => {
    const s = document.getElementById(id); if (!s) return;
    [...s.children].forEach(c => { if (!c.matches(sel) && c.tagName !== 'SPAN') cut(c); });
  });
  // inside the attention chart: drop legend and certainty caption
  document.querySelectorAll('#attention .chart-legend, #attention figcaption').forEach(cut);
  // personal note: label, title, caption, "Where I stand", "The bottom line"
  const pn = document.getElementById('personal-note');
  if (pn) {
    const kids = [...pn.children], h3s = kids.filter(c => c.tagName === 'H3');
    const first = h3s[0], last = h3s[h3s.length - 1];
    let grp = null;
    kids.forEach(c => { if (c.tagName === 'H3') grp = c; if (grp && grp !== first && grp !== last) cut(c); });
  }
  const hidden = el => !!el && !!el.closest('.sf-cut');

  // ---- reading weights on content folds ----
  const folds = [...document.querySelectorAll('main details, details')].filter(d =>
    !d.classList.contains('sources') && !d.classList.contains('navmenu') && d.querySelector(':scope > summary') &&
    (d.classList.contains('more') || d.classList.contains('trait-more') || d.classList.contains('howmade')));
  folds.forEach(d => {
    const s = d.querySelector(':scope > summary');
    const w = [...d.children].filter(c => c !== s).reduce((a, c) => a + words(c), 0);
    const m = mins(w);
    d.dataset.weight = m;
    if (!s.querySelector('.rm-time')) { const t = document.createElement('span'); t.className = 'rm-time'; t.textContent = L.min(m); s.append(' ', t); }
  });
  // section weights on the Read in Full links
  document.querySelectorAll('a.sf-full-link').forEach(a => {
    const t = document.getElementById(a.getAttribute('href').slice(1));
    if (t && !a.querySelector('.rm-time')) { const sp = document.createElement('span'); sp.className = 'rm-time'; sp.textContent = L.read(mins(words(t))); a.append(' ', sp); }
  });

  // ---- switch, meter, toast ----
  const sw = document.querySelector('.sf-switch');
  const toast = document.createElement('div'); toast.className = 'sf-toast'; toast.setAttribute('aria-live', 'polite'); document.body.append(toast);
  const say = msg => { toast.textContent = msg; toast.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('on'), 2400); };
  const live = () => folds.filter(f => !hidden(f));
  let meter = null;
  const paintMeter = () => {
    const thumb = document.querySelector('.sk-thumb');
    if (!meter && thumb) { meter = document.createElement('span'); meter.className = 'sf-meter'; meter.innerHTML = '<span></span>'; thumb.append(meter); }
    const l = live(); if (meter) meter.firstChild.style.width = (l.length ? Math.round(100 * l.filter(f => f.open).length / l.length) : 0) + '%';
  };
  addEventListener('load', paintMeter);

  let mode = 'full';
  try { mode = sessionStorage.getItem(KEY) === 'short' ? 'short' : 'full'; } catch (e) {}
  let points = 0, opened = 0, nextAt = 2;
  const auto = new Set();

  const openSlow = f => {
    f.classList.add('sf-auto'); f.open = true;
    const body = [...f.children].filter(c => c.tagName !== 'SUMMARY');
    const h = body.reduce((a, c) => a + c.getBoundingClientRect().height, 0);
    const dur = 1600, start = performance.now();
    body.forEach(c => { c.style.overflow = 'hidden'; });
    const step = now => {
      const p = Math.min(1, (now - start) / dur), e = p * p * p; // slow, then accelerating
      body.forEach(c => { c.style.maxHeight = (e * h + 2) + 'px'; c.style.opacity = String(0.2 + 0.8 * p); });
      if (p < 1) requestAnimationFrame(step);
      else body.forEach(c => { c.style.maxHeight = ''; c.style.opacity = ''; c.style.overflow = ''; });
    };
    requestAnimationFrame(step); auto.add(f);
  };

  const navLinks = [...document.querySelectorAll('.navmenu a[href^="#"], .sidenav a[href^="#"]')];
  const firstInView = () => [...document.querySelectorAll('main section[id], body section[id]')].find(s => s.id && !hidden(s) && s.getBoundingClientRect().bottom > 90);

  const setMode = (m, keep) => {
    const anchor = keep ? firstInView() : null;
    const off = anchor ? anchor.getBoundingClientRect().top : 0;
    mode = m;
    try { sessionStorage.setItem(KEY, m); } catch (e) {}
    root.classList.toggle('sf-short', m === 'short');
    if (sw) sw.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    auto.forEach(f => f.classList.remove('sf-auto')); auto.clear();
    if (m === 'short') folds.forEach(f => { f.open = false; });
    points = 0; opened = 0; nextAt = 2;
    navLinks.forEach(a => { const t = document.getElementById(a.getAttribute('href').slice(1)); a.classList.toggle('sf-in-full', m === 'short' && hidden(t)); a.dataset.sfTag = L.full; });
    if (anchor && !hidden(anchor)) scrollTo({ top: scrollY + anchor.getBoundingClientRect().top - off, behavior: 'instant' });
    paintMeter();
    dispatchEvent(new Event('resize'));
  };

  if (sw) sw.addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.mode !== mode) setMode(b.dataset.mode, true); });

  // links to a part hidden in Short: switch to Full, then go there
  const pad = () => parseFloat(getComputedStyle(root).scrollPaddingTop) || 80;
  const jumpTo = t => {
    const go = () => { const d = t.getBoundingClientRect().top - pad(); if (Math.abs(d) > 3) scrollTo({ top: scrollY + d, behavior: 'instant' }); };
    go(); [120, 450, 1100].forEach(ms => setTimeout(go, ms));
  };
  const goFull = (t, hash) => {
    setMode('full');
    const nm = document.querySelector('.navmenu[open]'); if (nm) nm.open = false;
    try { history.replaceState(null, '', hash); } catch (e) {}
    jumpTo(t);
  };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || mode !== 'short') return;
    const hash = a.getAttribute('href'); if (hash.length < 2) return;
    const t = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (t && (hidden(t) || a.classList.contains('sf-full-link'))) { e.preventDefault(); e.stopPropagation(); goFull(t, hash); }
  }, true);

  // gradual opening in Short, only for folds that stay in Short, only below the reader
  folds.forEach(f => {
    f.querySelector(':scope > summary').addEventListener('click', () => {
      if (mode !== 'short' || f.open) return;
      const gain = 1 + Math.floor(((+f.dataset.weight || 1) - 1) / 2);
      setTimeout(() => {
        points += gain; let n = 0;
        while (points >= nextAt) {
          nextAt += 2 + opened;
          const below = live().find(g => g !== f && !g.open && g.getBoundingClientRect().top > innerHeight * 0.6);
          if (!below) break;
          openSlow(below); opened++; n++;
        }
        if (n) say(n === 1 ? L.one : L.many(n));
        paintMeter();
      }, 0);
    });
    f.addEventListener('toggle', paintMeter);
  });

  setMode(mode);
  if (mode === 'short' && location.hash.length > 1) {
    const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (hidden(t)) goFull(t, location.hash);
  }
})();
