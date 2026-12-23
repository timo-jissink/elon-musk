// Short | Full reading mode (Round 50n: Short keeps the visuals and folds sections in instead of removing them) and reading weights. Session only (sessionStorage), no user data.
(() => {
  const root = document.documentElement;
  const NL = (root.lang || '').toLowerCase().startsWith('nl');
  const L = NL
    ? { open: 'Open onderdeel', close: 'Inklappen', back: 'Weer inklappen', one: 'Een stuk verderop is voor je geopend', many: n => n + ' stukken verderop zijn voor je geopend', min: n => '+' + n + ' min', read: n => n + ' min' }
    : { open: 'Open section', close: 'Fold in', back: 'Fold back up', one: 'A later fold opened below', many: n => n + ' later folds opened below', min: n => '+' + n + ' min', read: n => n + ' min' };
  const KEY = 'sf-mode';
  const WPM = 200;
  const words = el => (el.textContent.trim().match(/\S+/g) || []).length;
  const mins = n => Math.max(1, Math.ceil(n / WPM));

  // ---- Round 50n: Short = the same page, with some sections folded in (not removed) ----
  const FOLD = ['energy', 'neuralink', 'the-boring-company', 'openai-and-xai', 'the-human-side', 'contested-stories', 'free-speech-vs-cancel-culture'];
  // text-only extras that Short leaves out in the sections it keeps open; photos, charts, quotes and folds stay
  const CUT = {
    'attention': '.chart-legend, figure.chart-fig > figcaption',
    'one-trait-two-sides': ':scope > .sf-traits, .trait-intro',
    'tesla-and-the-ev-push': ':scope > p.impact, :scope > p.why-echo',
    'spacex': ':scope > p.impact, :scope > p.why-echo, :scope > .table-wrap, :scope > h3, :scope > dl.rows, :scope > aside.calc-note, :scope > p.caption, .ck-row[data-k="xl18"], details.chart-data',
    'starlink': ':scope > p.impact, :scope > p:not(.inshort), :scope > aside, :scope > h3, :scope > h3 ~ :not(details.sources)'
  };
  const cut = el => el.classList.add('sf-cut');
  Object.entries(CUT).forEach(([id, sel]) => { const s = document.getElementById(id); if (s) s.querySelectorAll(sel).forEach(cut); });
  const foldSecs = FOLD.map(id => document.getElementById(id)).filter(Boolean);
  foldSecs.forEach(s => {
    s.classList.add('sf-fold');
    const h = s.querySelector(':scope > h2');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sf-unfold'; b.setAttribute('aria-expanded', 'false');
    b.innerHTML = '<span class="sf-unfold-t"></span>'; // Round 50q: no reading time on the fold button; it stays beside the heading
    // v15.3.1: heading, then the summary line, then the Open section button
    const sum = h && h.nextElementSibling && h.nextElementSibling.classList.contains('sf-fold-sum') ? h.nextElementSibling : null;
    if (sum) sum.after(b); else if (h) h.after(b); else s.prepend(b);
    // v16.1.0: desktop preview thumbnail reusing the section's first photo (hidden when unfolded & on mobile)
    const firstImg = s.querySelector('.figs img, figure img');
    if (firstImg && firstImg.getAttribute('src')) {
      const fig = document.createElement('figure');
      fig.className = 'sf-fold-thumb';
      fig.setAttribute('aria-hidden', 'true');
      const im = document.createElement('img');
      im.src = firstImg.getAttribute('src');
      im.alt = '';
      im.loading = 'lazy';
      im.decoding = 'async';
      if (firstImg.style && firstImg.style.objectPosition) im.style.objectPosition = firstImg.style.objectPosition;
      fig.append(im);
      s.prepend(fig);
      s.classList.add('sf-has-thumb');
    }
  });
  // Round 50s: the fold summaries are written into each folded section in the HTML ("The rest, in short" is gone)
  foldSecs.forEach(s => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sf-foldback';
    b.innerHTML = '<span aria-hidden="true">▴</span> ';
    b.append(L.back);
    s.append(b);
  });
  const isClosed = s => !!s && s.classList.contains('sf-fold') && !s.classList.contains('sf-open');
  // personal note in Short (Round 50s): keep "Where I stand", "Why he resonates with me", the Cybercab visit with Timo's photo, and "The bottom line"
  const pn = document.getElementById('personal-note');
  if (pn) {
    const kids = [...pn.children], h3s = kids.filter(c => c.tagName === 'H3');
    const keep = new Set([h3s[0], h3s[1], h3s[h3s.length - 3], h3s[h3s.length - 1]]); // the Cybercab visit is the third h3 from the end
    let grp = null;
    kids.forEach(c => { if (c.tagName === 'H3') grp = c; if (grp && !keep.has(grp)) cut(c); });
  }
  const hidden = el => !!el && (!!el.closest('.sf-cut') || isClosed(el.closest('section.sf-fold')));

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


  // ---- Round 50u: silky motion helpers ----
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)');
  const motionOK = () => !REDUCED.matches;
  const anims = new WeakMap();
  const runAnim = (el, frames, opts, done) => {
    const prev = anims.get(el); if (prev) { try { prev.cancel(); } catch (e) {} }
    const a = el.animate(frames, opts); anims.set(el, a);
    a.onfinish = () => { if (anims.get(el) === a) anims.delete(el); if (done) done(); };
    a.oncancel = () => { if (anims.get(el) === a) anims.delete(el); };
    return a;
  };
  const EASE = 'cubic-bezier(.22,.7,.25,1)';
  const barBottom = () => { let b = 0; document.querySelectorAll('#preview-bar, .topbar').forEach(e => { const cs = getComputedStyle(e); if (cs.position === 'sticky' || cs.position === 'fixed') b = Math.max(b, e.getBoundingClientRect().bottom); }); return b; };
  const vis = el => !!el && el.getClientRects().length > 0;
  // keep an element at the same viewport position (anchor)
  const keepAt = (el, top) => { if (!el || !vis(el)) return; const d = el.getBoundingClientRect().top - top; if (Math.abs(d) > 0.5) scrollTo({ top: scrollY + d, behavior: 'instant' }); };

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

  const gbMore = [...document.querySelectorAll('#grok-bot > details.gb-more, #where-he-falls-short > details.wfs-more')];
  let mode = 'full';
  const qp = new URLSearchParams(location.search), qm = (qp.get('mode') || '').toLowerCase();
  if (qp.has('short') || qm === 'short') mode = 'short';
  else if (qp.has('full') || qm === 'full') mode = 'full';
  else { try { mode = sessionStorage.getItem(KEY) === 'short' ? 'short' : 'full'; } catch (e) {} }
  // v16.1.1: Short is linkable (?short); the address bar and language switch always carry the active mode
  const withShort = (q, m) => { q = q.replace(/^\?/, ''); return m === 'short' ? '?' + (q ? q + '&short' : 'short') : (q ? '?' + q : ''); };
  const syncUrl = (m, hashOverride) => {
    const p = new URLSearchParams(location.search); ['short', 'full', 'mode'].forEach(k => p.delete(k));
    const next = location.pathname + withShort(p.toString(), m) + (hashOverride !== undefined ? hashOverride : location.hash);
    try { history.replaceState(null, '', next); } catch (e) {}
  };
  const syncLang = m => document.querySelectorAll('a[data-lang-switch]').forEach(a => {
    if (!a.dataset.baseHref) a.dataset.baseHref = a.getAttribute('href');
    const b = a.dataset.baseHref, i = b.indexOf('#'), path = i < 0 ? b : b.slice(0, i), h = i < 0 ? '' : b.slice(i);
    const j = path.indexOf('?'); a.setAttribute('href', (j < 0 ? path : path.slice(0, j)) + withShort(j < 0 ? '' : path.slice(j + 1), m) + h);
  });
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

  // menu: in Short a fully folded section is not listed; once unfolded it is
  const refreshMenu = () => navLinks.forEach(a => {
    const t = document.getElementById(a.getAttribute('href').slice(1)); const li = a.closest('li') || a;
    li.classList.toggle('sf-menu-off', mode === 'short' && !!t && (isClosed(t) || !!t.closest('.sf-cut')));
  });
  const RELATED = {
    'attention': ['the-human-side', 'where-he-falls-short'],
    'one-trait-two-sides': ['the-human-side', 'where-he-falls-short'],
    'tesla-and-the-ev-push': ['energy', 'where-he-falls-short'],
    'spacex': ['energy', 'neuralink'],
    'starlink': ['contested-stories', 'energy'],
    'energy': ['the-boring-company', 'openai-and-xai'],
    'neuralink': ['openai-and-xai', 'the-boring-company'],
    'the-boring-company': ['energy', 'neuralink'],
    'openai-and-xai': ['neuralink', 'free-speech-vs-cancel-culture'],
    'the-human-side': ['contested-stories', 'free-speech-vs-cancel-culture'],
    'contested-stories': ['free-speech-vs-cancel-culture', 'where-he-falls-short'],
    'free-speech-vs-cancel-culture': ['contested-stories', 'where-he-falls-short'],
    'where-he-falls-short': ['contested-stories', 'free-speech-vs-cancel-culture']
  };
  const suggestRelated = fromId => {
    if (mode !== 'short' || !fromId) return;
    (RELATED[fromId] || []).forEach(id => {
      const sec = document.getElementById(id);
      if (isClosed(sec)) {
        const btn = sec.querySelector(':scope > .sf-unfold');
        if (btn) btn.classList.add('sf-suggest');
      }
    });
  };
  const clearSuggestions = () => document.querySelectorAll('.sf-unfold.sf-suggest').forEach(b => b.classList.remove('sf-suggest'));
  const setFold = (s, open, quiet) => {
    s.classList.toggle('sf-open', open);
    const b = s.querySelector(':scope > .sf-unfold');
    if (b) {
      b.setAttribute('aria-expanded', String(open));
      b.querySelector('.sf-unfold-t').textContent = open ? L.close : L.open;
      if (open) b.classList.remove('sf-suggest');
    }
    if (open && !quiet) suggestRelated(s.id);
    if (!quiet) { refreshMenu(); paintMeter(); dispatchEvent(new Event('resize')); }
  };
  // Round 50u: open/close a folded Short section with a smooth height + opacity glide, keeping the heading in place
  const foldAnims = new WeakMap();
  const foldSection = (s, open, backToHeading) => {
    const h = s.querySelector(':scope > h2');
    const prev = foldAnims.get(s); if (prev) prev();
    const anchor = backToHeading && h ? h : (h || s);
    const top0 = anchor.getBoundingClientRect().top;
    const h0 = s.getBoundingClientRect().height;
    const kids = [...s.children];
    const wasShown = new Set(kids.filter(vis));
    const baseOv = s.style.overflow;
    const clear = () => { s.style.height = ''; s.style.overflow = baseOv; s.classList.remove('sf-folding-shut'); foldAnims.delete(s); };
    if (open) {
      setFold(s, true);
      keepAt(anchor, top0);
      const h1 = s.getBoundingClientRect().height;
      if (!motionOK() || Math.abs(h1 - h0) < 2) return;
      s.style.overflow = 'hidden';
      const a = s.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 280, easing: EASE });
      foldAnims.set(s, () => { a.cancel(); clear(); });
      a.onfinish = () => { clear(); dispatchEvent(new Event('resize')); };
      kids.filter(k => vis(k) && !wasShown.has(k)).forEach(k => k.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: EASE }));
      return;
    }
    // closing: measure the folded height first, then shrink while the content is still drawn, then fold
    setFold(s, false, true);
    const h1 = s.getBoundingClientRect().height;
    setFold(s, true, true);
    const shut = () => {
      setFold(s, false);
      clear();
      if (backToHeading && h) scrollTo({ top: scrollY + h.getBoundingClientRect().top - barBottom() - 12, behavior: motionOK() ? 'smooth' : 'instant' });
      else keepAt(anchor, top0);
    };
    if (!motionOK() || Math.abs(h1 - h0) < 2) { shut(); return; }
    s.classList.add('sf-folding-shut');
    s.style.overflow = 'hidden';
    kids.filter(k => wasShown.has(k) && k !== h && !k.classList.contains('sf-unfold')).forEach(k => k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease', fill: 'forwards' }));
    const a = s.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 280, easing: EASE });
    foldAnims.set(s, () => { a.cancel(); s.getAnimations({ subtree: true }).forEach(x => x.cancel()); clear(); });
    a.onfinish = () => { s.getAnimations({ subtree: true }).forEach(x => { if (x !== a) x.cancel(); }); shut(); };
  };
  foldSecs.forEach(s => {
    s.querySelector(':scope > .sf-unfold').addEventListener('click', () => {
      const open = !s.classList.contains('sf-open');
      const top = s.getBoundingClientRect().top;
      foldSection(s, open, !open && top < 0);
    });
    s.querySelector(':scope > .sf-foldback').addEventListener('click', () => { if (s.classList.contains('sf-open')) foldSection(s, false, true); });
    const h = s.querySelector(':scope > h2');
    if (h) h.addEventListener('click', () => { if (mode === 'short' && isClosed(s)) foldSection(s, true, false); });
  });
  const navLinks = [...document.querySelectorAll('.navmenu a[href^="#"], .sidenav a[href^="#"]')];
  const firstInView = () => [...document.querySelectorAll('main section[id], body section[id]')].find(s => s.id && !hidden(s) && s.getBoundingClientRect().bottom > 90);

  // Round 50u: zero-jump switch. Anchor = the visible block on the reader's eye line (just below the sticky bars).
  const BLOCK = 'p, h2, h3, h4, li, figure, blockquote, aside, summary, dt, dd, tr, .row';
  const eyeAnchor = () => {
    const line = barBottom() + 10;
    const blocks = [...document.querySelectorAll('main *')].filter(e => e.matches(BLOCK) && vis(e) && !e.closest('.sf-fold-sum'));
    let hit = null;
    for (const e of blocks) { const r = e.getBoundingClientRect(); if (r.top <= line && r.bottom > line) hit = e; } // innermost/last crossing block
    if (!hit) hit = blocks.find(e => e.getBoundingClientRect().top > line) || null;
    if (!hit) return null;
    blocks.forEach(e => e.__sfTop = e.getBoundingClientRect().top);
    return { el: hit, top: hit.getBoundingClientRect().top, line, order: blocks };
  };
  const fallbackFor = a => {
    // Round 50u: anchor hidden in the new mode -> nearest block of the same section that is still visible and in normal flow
    // (floated side sources / side quotes sit in the margin, not on the reading line)
    const sec = a.el.closest('main section');
    const i = a.order.indexOf(a.el);
    const ok = e => (!sec || e.closest('main section') === sec) && vis(e) && !e.closest('details.sources') && getComputedStyle(e.closest('blockquote, aside, figure') || e).float === 'none' && getComputedStyle(e).float === 'none';
    for (let k = i - 1; k >= 0; k--) { const e = a.order[k]; if (ok(e)) return e; }
    for (let k = i + 1; k < a.order.length; k++) { const e = a.order[k]; if (ok(e)) return e; }
    const h = sec && sec.querySelector(':scope > h2');
    return h && vis(h) ? h : null;
  };
  const setMode = (m, keep) => {
    const a = keep && m !== mode ? eyeAnchor() : null;
    mode = m;
    try { sessionStorage.setItem(KEY, m); } catch (e) {}
    syncUrl(m); syncLang(m);
    root.classList.toggle('sf-short', m === 'short');
    if (sw) sw.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    auto.forEach(f => f.classList.remove('sf-auto')); auto.clear();
    if (m === 'short') folds.forEach(f => { f.open = false; });
    gbMore.forEach(d => { d.open = m !== 'short'; }); // Round 50t: Grok Bot details open in Full, folded in Short
    points = 0; opened = 0; nextAt = 2;
    if (m === 'short') foldSecs.forEach(s => setFold(s, false, true));
    refreshMenu();
    if (a) {
      if (vis(a.el)) keepAt(a.el, a.top);
      else {
        const f = fallbackFor(a);
        if (f) {
          // anchor hidden: keep the nearest still-visible neighbour where it was, unless it was off-screen or does not reach the eye line;
          // then bring that neighbour onto the eye line so the reader stays in the same spot of the section
          const t0 = f.__sfTop, r = f.getBoundingClientRect();
          const onScreen = typeof t0 === 'number' && t0 > barBottom() - 4 && t0 < innerHeight - 8;
          if (onScreen && r.top <= a.line + 4) keepAt(f, t0);
          else scrollTo({ top: scrollY + r.top - (a.line - 6), behavior: 'instant' });
        }
      }
    }
    if (a && motionOK()) {
      // silky settle: blocks that were hidden before the switch fade in
      const wasVis = new Set(a.order);
      [...document.querySelectorAll('main *')].filter(e => e.matches(BLOCK) && vis(e) && !wasVis.has(e) && !e.closest('.sf-settle')).slice(0, 80)
        .forEach(e => { e.classList.add('sf-settle'); setTimeout(() => e.classList.remove('sf-settle'), 340); });
    }
    if (keep && motionOK()) {
      root.classList.add('sf-knob-glide');
      clearTimeout(setMode.gt); setMode.gt = setTimeout(() => root.classList.remove('sf-knob-glide'), 420);
    }
    if (mode !== 'short') clearSuggestions();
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
  const openIn = (t, hash) => {
    const s = t.closest('section.sf-fold'); if (s) setFold(s, true);
    const nm = document.querySelector('.navmenu[open]'); if (nm) nm.open = false;
    syncUrl(mode, hash);
    jumpTo(t);
  };
  const goFull = (t, hash) => {
    setMode('full');
    const nm = document.querySelector('.navmenu[open]'); if (nm) nm.open = false;
    syncUrl('full', hash);
    jumpTo(t);
  };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || mode !== 'short') return;
    const hash = a.getAttribute('href'); if (hash.length < 2) return;
    const t = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!t) return;
    if (isClosed(t.closest('section.sf-fold'))) { e.preventDefault(); e.stopPropagation(); openIn(t, hash); }
    else if (t.closest('.sf-cut')) { e.preventDefault(); e.stopPropagation(); goFull(t, hash); }
  }, true);

  // v16.1.0: hash jumps open any closed <details> around the target (e.g. #memphis-datacenter)
  const openAnc = t => { for (let d = t.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) if (!d.open) d.open = true; };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    const h = a.getAttribute('href'); if (h.length < 2) return;
    const t = document.getElementById(decodeURIComponent(h.slice(1))); if (t) openAnc(t);
  }, true);
  if (location.hash.length > 1) { const t0 = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t0) openAnc(t0); }

  // v15.3.2: no silent auto-open; opening a fold in Short softly glows related folded sections
  folds.forEach(f => {
    f.querySelector(':scope > summary').addEventListener('click', () => {
      if (mode !== 'short' || f.open) return;
      const sec = f.closest('main section');
      setTimeout(() => {
        if (sec) suggestRelated(sec.id);
        paintMeter();
      }, 0);
    });
    f.addEventListener('toggle', paintMeter);
  });

  // ---- Round 50o: Short Scorecard as one line per item; the full table sits in a closed fold ----
  const sc = document.getElementById('scorecard');
  if (sc) {
    const tw = sc.querySelector(':scope > .table-wrap');
    if (tw) {
      const list = document.createElement('ul'); list.className = 'sf-only sf-score';
      tw.querySelectorAll('tbody tr').forEach(tr => {
        const li = document.createElement('li');
        const a = document.createElement('span'); a.className = 'sf-score-a'; a.textContent = tr.querySelector('th').textContent.trim();
        li.append(a);
        const tag = tr.querySelector('.tag'); if (tag) li.append(tag.cloneNode(true));
        list.append(li);
      });
      const det = document.createElement('details'); det.className = 'more sf-only sf-score-more';
      const sum = document.createElement('summary'); sum.textContent = NL ? 'De volledige balans' : 'The full scorecard';
      det.append(sum, tw.cloneNode(true));
      tw.after(list, det);
      tw.classList.add('sf-score-full');
    }
  }
  // ---- Round 50n: Short shows names on the attention chart instead of the legend ----
  const attLabels = () => {
    const names = {};
    document.querySelectorAll('#attention .chart-legend span').forEach(sp => { const i = sp.querySelector('i'); if (i) names[i.style.background.replace(/\s/g, '')] = sp.textContent.trim(); });
    const NS = 'http://www.w3.org/2000/svg';
    const mk = (tag, at) => { const e = document.createElementNS(NS, tag); Object.entries(at).forEach(([k, v]) => e.setAttribute(k, v)); return e; };
    const rgb = hex => { const n = parseInt(hex.slice(1), 16); return 'rgb(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ')'; };
    document.querySelectorAll('#attention svg.chart').forEach(svg => {
      if (svg.querySelector('.att-lab')) return;
      const desk = svg.classList.contains('chart-d');
      const vb = svg.getAttribute('viewBox').split(/\s+/).map(Number);
      const have = new Set([...svg.querySelectorAll('text')].map(t => t.textContent.trim()));
      const bands = [...svg.querySelectorAll('polygon')].map(pg => {
        const pts = pg.getAttribute('points').trim().split(/\s+/).map(p => p.split(',').map(Number));
        const n = pts.length / 2, up = pts.slice(0, n), lo = pts.slice(n).reverse();
        const fill = pg.getAttribute('fill');
        return { name: names[rgb(fill).replace(/\s/g, '')] || '', fill, up, lo, n };
      }).filter(b => b.name);
      const g = mk('g', { class: 'att-lab', 'pointer-events': 'none' });
      {
        // names at the right end of each band that is still there in the last year; the chart grows to the right to fit
        const fs = desk ? 17 : 19, gap = desk ? 24 : 23, ext = desk ? 175 : 118;
        const nm = n => desk ? n : n.replace(' (OpenAI, xAI)', '').replace('Other ventures', 'Other').replace('Politics & DOGE', 'Politics').replace('Twitter / X', 'Twitter/X');
        const x0 = Math.max(...bands.map(b => b.up[b.n - 1][0]));
        const items = bands.map(b => {
          // the last year in which the band is still visible (bands that ended earlier, like PayPal, keep their name inside the chart)
          let i = b.n - 1; while (i > 0 && Math.abs(b.lo[i][1] - b.up[i][1]) <= 1) i--;
          const a = b.up[i][1], z = b.lo[i][1];
          return { b, x: b.up[i][0], th: Math.abs(z - a), y: (a + z) / 2, late: i >= b.n * 0.7 };
        }).filter(o => o.th > 1 && o.late).sort((p, q) => p.y - q.y);
        items.forEach((o, i) => { o.ly = i ? Math.max(o.y, items[i - 1].ly + gap) : o.y; });
        const yMax = Math.max(...bands.map(b => Math.max(...b.lo.map(p => p[1])))) - 6;
        const over = items.length ? items[items.length - 1].ly - yMax : 0; if (over > 0) items.forEach(o => { o.ly -= over; });
        for (let i = items.length - 2; i >= 0; i--) items[i].ly = Math.min(items[i].ly, items[i + 1].ly - gap);
        const lx = Math.max(x0, vb[2] - (desk ? 22 : 20)) + (desk ? 34 : 28);
        items.forEach(o => {
          g.append(mk('path', { d: 'M' + (o.x + 3) + ' ' + o.y.toFixed(1) + ' L' + (lx - 14) + ' ' + o.ly.toFixed(1), stroke: '#6b7686', 'stroke-width': '1', fill: 'none' }));
          g.append(mk('rect', { x: lx - 11, y: (o.ly - 6).toFixed(1), width: 12, height: 12, rx: 2, fill: o.b.fill, stroke: '#0b0d11', 'stroke-width': '.8' }));
          const t = mk('text', { x: lx + 6, y: (o.ly + fs * 0.35).toFixed(1), 'font-size': String(fs), fill: '#c9cfda' }); t.textContent = nm(o.b.name); g.append(t);
        });
        svg.dataset.vbFull = vb.join(' ');
        svg.dataset.vbShort = [vb[0], vb[1], vb[2] + ext, vb[3]].join(' ');
      }
      svg.append(g);
    });
  };
  attLabels();
  // ---- Round 50o: phone Short chart labels that would run past the edge go on two lines ----
  document.querySelectorAll('#attention svg.chart-m .att-lab text').forEach(t => {
    const vb = t.ownerSVGElement.dataset.vbShort; if (!vb) return;
    const right = Number(vb.split(/\s+/)[2]) - 4;
    const bb = t.getBBox();
    if (bb.x + bb.width <= right) return;
    const words = t.textContent.trim().split(/\s+/); if (words.length < 2) return;
    let best = 1, bw = Infinity;
    for (let k = 1; k < words.length; k++) { const d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length); if (d < bw) { bw = d; best = k; } }
    const x = t.getAttribute('x'), y = parseFloat(t.getAttribute('y'));
    t.textContent = '';
    [words.slice(0, best).join(' '), words.slice(best).join(' ')].forEach((line, i) => {
      const sp = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
      sp.setAttribute('x', x); sp.setAttribute('y', (y + (i ? 10 : -10)).toFixed(1)); sp.textContent = line; t.append(sp);
    });
  });
  const paintAtt = () => document.querySelectorAll('#attention svg.chart').forEach(svg => { if (svg.dataset.vbShort) svg.setAttribute('viewBox', mode === 'short' ? svg.dataset.vbShort : svg.dataset.vbFull); });
  if (sw) sw.addEventListener('click', () => setTimeout(() => { paintAtt(); paintScores(); }, 0));
  // ---- Round 50p: felt reading score = length (words / 200), adjusted modestly by retention, interest, density, visuals and position ----
  // ratings per section: [retention 1-3, interest 1-3, density 1-3, visuals 1-3]
  const RATE = {
    'why-he-does-it': [3, 2, 1, 2], 'kf': [3, 3, 1, 2], 'attention': [2, 2, 3, 3], 'one-trait-two-sides': [3, 3, 1, 3],
    'tesla-and-the-ev-push': [3, 3, 1, 3], 'spacex': [2, 3, 3, 3], 'starlink': [3, 3, 1, 2], 'energy': [2, 2, 2, 3],
    'neuralink': [3, 3, 2, 2], 'the-boring-company': [2, 2, 1, 2], 'openai-and-xai': [2, 2, 1, 1], 'grok-bot': [2, 1, 1, 2],
    'paypal': [2, 2, 1, 1], 'the-human-side': [3, 3, 1, 2], 'contested-stories': [3, 3, 1, 3],
    'free-speech-vs-cancel-culture': [2, 3, 1, 3], 'where-he-falls-short': [2, 2, 3, 1], 'scorecard': [2, 2, 3, 1],
    'personal-note': [3, 2, 1, 2], 'sources': [1, 1, 2, 1], 'image-credits': [1, 1, 1, 1]
  };
  const allSecs = [...document.querySelectorAll('main section')];
  const wordsShown = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n, c = 0; while ((n = w.nextNode())) { let ok = true; for (let a = n.parentElement; a && a !== root.parentElement; a = a.parentElement) { if (getComputedStyle(a).display === 'none' || a.tagName === 'SCRIPT' || a.classList.contains('sf-fold-sum')) { ok = false; break; } } if (ok) c += (n.textContent.match(/\S+/g) || []).length; } return c; };
  const wordsAll = root => { const c = root.cloneNode(true); c.querySelectorAll('.sf-fold-sum').forEach(e => e.remove()); return (c.textContent.match(/\S+/g) || []).length; };
  const keyOf = s => s.id || 'kf';
  const posOf = s => { const list = allSecs.filter(x => x.offsetParent || x.classList.contains('sf-fold')); const i = list.indexOf(s); return list.length > 1 && i >= 0 ? i / (list.length - 1) : 0; };
  const factor = (s, rate) => { const [r, it, d, v] = rate; const p = posOf(s); return (1 + 0.05 * (2 - r)) * (1 + 0.05 * (2 - it)) * (1 + 0.05 * (d - 2)) * (1 - 0.05 * (v - 2)) * (1 + 0.10 * p); };
  const score = (mins, s, rate) => Math.max(1, Math.round(mins * factor(s, rate)));
  const lab = n => NL ? n + ' min lezen' : n + ' min read';
  const setLab = (host, n, before) => { let t = host.querySelector(':scope > .rm-time.rp-score'); if (!t) { t = document.createElement('span'); t.className = 'rm-time rp-score'; if (before) host.insertBefore(t, before); else host.append(' ', t); } t.textContent = lab(n); };
  const table = [];
  const paintScores = () => {
    table.length = 0;
    allSecs.forEach(s => {
      const k = keyOf(s), rate = RATE[k]; if (!rate) return;
      const h = s.querySelector(':scope > h2'); if (!h) return;
      if (k === 'sources' || k === 'image-credits') return; // Round 50q: reference lists carry no reading score
      const folded = s.classList.contains('sf-fold');
      // a folded section in Short is scored on its full content (what opening it shows)
      const w = (mode === 'short' && folded) ? wordsShown(s) + [...s.children].filter(c => getComputedStyle(c).display === 'none' && !c.classList.contains('sf-unfold') && !c.classList.contains('fig-progress')).reduce((a, c) => a + wordsAll(c), 0) : wordsShown(s);
      const L0 = w / WPM, n = score(L0, s, rate);
      const old = h.querySelector(':scope > .rm-time.rp-score'); if (old) old.remove();
      table.push([k, mode, w, +L0.toFixed(1), ...rate, +posOf(s).toFixed(2), n]);
    });
    folds.forEach(d => {
      const s = d.closest('main section'); const base = RATE[s ? keyOf(s) : 'kf'] || [2, 2, 2, 2];
      const body = [...d.children].filter(c => c.tagName !== 'SUMMARY');
      const w = body.reduce((a, c) => a + wordsAll(c), 0);
      const tb = body.reduce((a, c) => a + (c.matches('table') ? 1 : 0) + c.querySelectorAll('table').length, 0);
      const vis = body.reduce((a, c) => a + c.querySelectorAll('img, svg, blockquote').length, 0);
      const rate = [base[0], base[1], tb ? 3 : Math.min(base[2], 2), vis >= 2 ? 3 : vis === 1 ? 2 : 1];
      const L0 = w / WPM, n = score(L0, s || d, rate);
      d.dataset.weight = n;
      const t = d.querySelector(':scope > summary .rm-time'); if (t) t.textContent = '+' + n + ' min';
    });
    window.__rpTable = table;
  };
  // ---- Round 50u: silky <details> fold-outs (height + opacity), scroll kept in place ----
  (() => {
    const list = [...document.querySelectorAll('details')].filter(d => !d.closest('.scroll-knob'));
    list.forEach(d => {
      const sum = d.querySelector(':scope > summary'); if (!sum) return;
      let busy = false;
      sum.addEventListener('click', e => {
        if (!motionOK() || busy) { if (busy) e.preventDefault(); return; }
        if ((d.classList.contains('gb-more') || d.classList.contains('wfs-more')) && !root.classList.contains('sf-short')) return;
        e.preventDefault();
        busy = true;
        const isNav = d.classList.contains('navmenu');
        const anchorTop = sum.getBoundingClientRect().top;
        const h0 = d.getBoundingClientRect().height;
        const body = isNav ? d.querySelector(':scope > ol') : null;
        const opening = !d.open;
        const finish = () => { busy = false; d.style.height = ''; d.style.overflow = ''; };
        if (opening) {
          d.open = true;
          const h1 = d.getBoundingClientRect().height;
          if (!isNav) keepAt(sum, anchorTop);
          d.style.overflow = 'hidden';
          const target = body || d;
          runAnim(d, [{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 270, easing: EASE }, finish);
          [...d.children].filter(c => c !== sum).forEach(c => runAnim(c, [{ opacity: 0, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'none' }], { duration: 270, easing: EASE }));
          if (body) runAnim(body, [{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: EASE });
        } else {
          const closeNow = () => {
            d.open = false;
            if (!isNav) keepAt(sum, anchorTop);
            finish();
          };
          d.style.overflow = 'hidden';
          const hClosed = (() => { d.open = false; const h = d.getBoundingClientRect().height; d.open = true; return h; })();
          [...d.children].filter(c => c !== sum).forEach(c => runAnim(c, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease' }));
          if (body) runAnim(body, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 180, easing: 'ease' }, closeNow);
          const a = runAnim(d, [{ height: h0 + 'px' }, { height: hClosed + 'px' }], { duration: 250, easing: EASE }, body ? null : closeNow);
          if (body) a.onfinish = () => {};
        }
      });
    });
  })();

  // v16.1.0: Static, dismissible Latest update bar with 30-day auto-hide + manual "+N more" / "Recent updates" fold
  (() => {
    const wrap = document.getElementById('latest-update');
    if (!wrap) return;
    const bar = wrap.querySelector('.latest-bar');
    const panel = wrap.querySelector('.latest-panel');
    const archive = wrap.querySelector('.latest-archive');
    const moreBtn = wrap.querySelector('.latest-more-btn');
    const closeBtn = wrap.querySelector('.latest-close');
    const updated = wrap.getAttribute('data-updated') || '';
    const dismissKey = 'latest-dismissed-' + updated;
    const ts = Date.parse(updated + 'T00:00:00Z');
    const ageDays = Number.isFinite(ts) ? (Date.now() - ts) / 86400000 : 0;
    let dismissed = false;
    try { dismissed = sessionStorage.getItem(dismissKey) === '1'; } catch (e) {}

    const showArchiveOnly = () => {
      if (bar) bar.hidden = true;
      if (panel) panel.hidden = true;
      if (archive) archive.hidden = false;
    };

    if (ageDays > 30 || dismissed) {
      showArchiveOnly();
    } else {
      if (bar) bar.hidden = false;
      if (archive) archive.hidden = true;
    }

    if (moreBtn && panel) {
      moreBtn.addEventListener('click', () => {
        const open = panel.hidden;
        panel.hidden = !open;
        moreBtn.setAttribute('aria-expanded', String(open));
        if (!moreBtn.dataset.label) moreBtn.dataset.label = moreBtn.textContent;
        const nl = (document.documentElement.lang || '').toLowerCase().startsWith('nl');
        moreBtn.textContent = open ? (nl ? 'Verberg' : 'Hide') : moreBtn.dataset.label;
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        try { sessionStorage.setItem(dismissKey, '1'); } catch (e) {}
        showArchiveOnly();
      });
    }
  })();

  setMode(mode);
  paintAtt();
  paintScores();
  if (mode === 'short' && location.hash.length > 1) {
    const t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t && isClosed(t.closest('section.sf-fold'))) openIn(t, location.hash);
    else if (t && t.closest('.sf-cut')) goFull(t, location.hash);
  }
})();
