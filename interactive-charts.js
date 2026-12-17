// v15.3.0 preview: interactive charts.
// 1) Attention chart: 2002-2026 timeline scrubber (range slider, tap/drag on the chart, milestone chips) with a live read-out.
//    Shares are read straight from the chart's own polygons; the context lines restate facts from the fold below the chart.
// 2) Cost per kg to orbit: Full scale / Zoom: modern rockets toggle and tap/hover details.
(() => {
  const NL = (document.documentElement.lang || '').toLowerCase().startsWith('nl');
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  // ---------- 1) attention scrubber ----------
  const sec = document.getElementById('attention');
  const wrap = sec && sec.querySelector('.chart-scroll.fit');
  if (wrap) {
    const Y0 = 2002, Y1 = 2026, FIRST = 2000;
    const T = NL ? {
      prompt: 'Sleep de tijdlijn of tik op een jaar', year: 'Jaar', range: 'Kies een jaar', sure: 'Zekerheid',
      ctx: {
        2002: 'PayPal werd verkocht in okt 2002 en in jun 2002 richtte hij SpaceX op. Alleen data: er bestaat geen tijdsverdeling.',
        2003: 'Hij bouwt SpaceX op na de verkoop van PayPal. Alleen data: er bestaat geen tijdsverdeling.',
        2004: 'Tesla werd gefinancierd in 2004; als voorzitter kostte het hem ongeveer 15–30% van zijn tijd, de rest vooral SpaceX.',
        2005: 'Vooral SpaceX, met Tesla ongeveer 15–30% als voorzitter. Alleen data: de delen volgen waar hij aan bouwde.',
        2008: 'Crisis van 2008: hij werkte zeven dagen per week, verdeeld tussen Los Angeles (SpaceX) en de Bay Area (Tesla), terwijl beide bijna omvielen (Ashlee Vance).',
        2009: 'Hij verdeelde zijn tijd tussen Los Angeles (SpaceX) en de Bay Area (Tesla), zeven dagen per week (Ashlee Vance). Geen percentages, dus ongeveer gelijk.',
        2013: 'Geen genoemde verdeling: overbrugd tussen 2012 en 2017. SolarCity valt onder overige bedrijven.',
        2015: 'Geen genoemde verdeling. OpenAI start in dec 2015 en neemt een klein stukje.',
        2016: 'Geen genoemde verdeling. Neuralink (2016) en The Boring Company (dec 2016) nemen kleine stukjes.',
        2017: 'In juni 2017 zei hij tijdens de Tesla-call dat “90% plus” van zijn tijd naar Tesla en SpaceX ging; later in 2017 was het volgens zijn verklaring “bijna 100 procent Tesla”.',
        2018: 'Model 3-crisis: onder ede noemde hij Tesla “overwegend de crisis” van eind 2017 tot minstens 2020.',
        2019: 'Onder ede: Tesla was “overwegend de crisis van eind 2017 tot minstens 2020”. Het deel van SpaceX groeit weer.',
        2021: 'Geen genoemde verdeling. In nov 2021 noemde ongeveer een derde van zijn tweets Tesla of SpaceX (Washington Post).',
        2022: 'Twitter-deal: in mei kostte Twitter “minder dan 5%” van zijn tijd; na het sluiten van de deal in okt was het “het leeuwendeel”, ongeveer 17% voor het jaar.',
        2023: 'Twitter/X is het grootste blok (Isaacsons biografie). In juli 2023 richtte hij xAI op.',
        2024: 'Politiek steeg naar 17% van zijn posts (Washington Post). In juli steunde hij Trump en in het najaar voerde hij campagne.',
        2025: 'DOGE: in februari ging meer dan de helft van zijn posts over DOGE, de overheid of politiek; vanaf mei zou zijn DOGE-tijd volgens hem dalen naar een of twee dagen per week.',
        2026: 'In februari ging xAI op in SpaceX; hij bleef “dag en nacht” in Memphis voor de bouw van het xAI-datacenter. Na de tussentijdse verkiezingen zakte de politiek terug (tot 28 nov).'
      }
    } : {
      prompt: 'Drag the timeline or tap a year', year: 'Year', range: 'Choose a year', sure: 'How sure',
      ctx: {
        2002: 'PayPal was sold in Oct 2002, and he founded SpaceX in Jun 2002. Dates only: no time split exists.',
        2003: 'Building SpaceX after the PayPal sale. Dates only: no time split exists.',
        2004: 'Tesla was funded in 2004; as chairman it took about 15–30% of his time, the rest mostly SpaceX.',
        2005: 'Mostly SpaceX, with Tesla about 15–30% as chairman. Dates only: shares follow what he was building.',
        2008: '2008 crisis: he worked seven days a week, split between Los Angeles (SpaceX) and the Bay Area (Tesla), while both nearly went under (Ashlee Vance).',
        2009: 'He split his time between Los Angeles (SpaceX) and the Bay Area (Tesla), seven days a week (Ashlee Vance). No percentages given, so about even.',
        2013: 'No stated split: bridged between 2012 and 2017. SolarCity counts under other ventures.',
        2015: 'No stated split. OpenAI starts in Dec 2015 and takes a small slice.',
        2016: 'No stated split. Neuralink (2016) and The Boring Company (Dec 2016) start taking small slices.',
        2017: 'On Tesla’s June 2017 call he said “90% plus” of his time was Tesla and SpaceX; later in 2017 he testified it was “almost 100 percent Tesla”.',
        2018: 'Model 3 crunch: under oath he called Tesla “overwhelmingly the crisis” from late 2017 to at least 2020.',
        2019: 'Under oath: Tesla was “overwhelmingly the crisis for the years from late 2017 to at least 2020”. SpaceX’s share grows back.',
        2021: 'No stated split. In Nov 2021 about a third of his tweets mentioned Tesla or SpaceX (Washington Post).',
        2022: 'Twitter deal: in May Twitter took “less than 5%” of his time; after the deal closed in Oct it was “the lion’s share”, about 17% for the year.',
        2023: 'Twitter/X is the largest block (Isaacson’s biography). He founded xAI in July 2023.',
        2024: 'Politics rose to 17% of his posts (Washington Post). He endorsed Trump in July and campaigned in the autumn.',
        2025: 'DOGE: in February more than half his posts were about DOGE, government or politics; from May he said his DOGE time would drop to a day or two a week.',
        2026: 'xAI merged into SpaceX in February; he stayed in Memphis “night and day” for the xAI data-centre build. After the midterms, politics dropped back (to 28 Nov).'
      }
    };
    const ctxFor = y => { let k = y; while (k >= Y0 && !T.ctx[k]) k--; return T.ctx[k] || ''; };
    // legend names by colour
    const rgbHex = s => { const m = s.match(/\d+/g); return m ? '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('').toUpperCase() : s.toUpperCase(); };
    const names = {};
    sec.querySelectorAll('.chart-legend span').forEach(sp => { const i = sp.querySelector('i'); if (i) names[rgbHex(i.style.background)] = sp.textContent.trim(); });
    const short = n => n.replace(/\s*\(.*\)/, '').replace(' & DOGE', '').replace('Twitter / X', 'Twitter/X');
    const evNames = {};
    sec.querySelectorAll('.chart-ev .ev-swatch').forEach(s => { evNames[rgbHex(s.style.background)] = s.parentElement.textContent.trim(); });
    const svgs = [...wrap.querySelectorAll('svg.chart')];
    const parse = svg => {
      const bands = [...svg.querySelectorAll(':scope > polygon')].map(pg => {
        const pts = pg.getAttribute('points').trim().split(/\s+/).map(p => p.split(',').map(Number));
        const n = pts.length / 2;
        return { fill: pg.getAttribute('fill').toUpperCase(), up: pts.slice(0, n), lo: pts.slice(n).reverse(), n };
      });
      const n = bands[0].n, xs = bands[0].up.map(p => p[0]);
      const top = Math.min(...bands.flatMap(b => b.up.map(p => p[1]))), bot = Math.max(...bands.flatMap(b => b.lo.map(p => p[1])));
      const yr = [...svg.querySelectorAll(':scope > text')].find(t => t.textContent.trim() === String(FIRST));
      return { bands, n, xs, top, bot, step: xs[1] - xs[0], labY: yr ? +yr.getAttribute('y') : bot + 22, labFs: yr ? +yr.getAttribute('font-size') : 16 };
    };
    const geo = svgs.map(parse);
    const G = geo[0];
    const shares = y => {
      const i = y - FIRST;
      const th = G.bands.map(b => Math.abs(b.lo[i][1] - b.up[i][1]));
      const sum = th.reduce((a, c) => a + c, 0) || 1;
      return G.bands.map((b, k) => ({ fill: b.fill, name: names[b.fill] || '', pct: th[k] / sum * 100 }));
    };
    // evidence colour per year from the desktop chart's strip under the axis
    const evStrip = svgs[0] ? [...svgs[0].querySelectorAll(':scope > rect')].filter(r => r.getAttribute('height') === '10') : [];
    const evFor = y => { const r = evStrip[y - FIRST]; const c = r ? r.getAttribute('fill').toUpperCase() : ''; return { c, label: evNames[c] || '' }; };

    // playhead layer in each chart
    const heads = svgs.map((svg, si) => {
      const g0 = geo[si];
      const g = mk('g', { class: 'as-ph', 'pointer-events': 'none' });
      const band = mk('rect', { x: -g0.step / 2, y: g0.top, width: g0.step, height: g0.bot - g0.top, class: 'as-band' });
      const line = mk('line', { x1: 0, x2: 0, y1: g0.top - 4, y2: g0.bot, class: 'as-line' });
      const knob = mk('circle', { cx: 0, cy: g0.top - 4, r: 4.5, class: 'as-knob' });
      const lbg = mk('rect', { x: -26, y: g0.labY - g0.labFs - 1, width: 52, height: g0.labFs + 9, rx: 6, class: 'as-lbg' });
      const lt = mk('text', { x: 0, y: g0.labY, 'text-anchor': 'middle', 'font-size': g0.labFs, 'font-weight': '700', class: 'as-lt' });
      g.append(band, line, knob, lbg, lt);
      const hit = mk('rect', { x: g0.xs[Y0 - FIRST] - g0.step / 2, y: g0.top - 14, width: g0.xs[g0.n - 1] - g0.xs[Y0 - FIRST] + g0.step, height: g0.bot - g0.top + 14 + g0.labFs + 8, class: 'as-hit', fill: 'transparent' });
      svg.append(g, hit);
      // year ticks under the axis: hidden while the playhead label sits on top of them
      const ticks = [...svg.querySelectorAll(':scope > text')].filter(t => /^\d{4}$/.test(t.textContent.trim()) && Math.abs(+t.getAttribute('y') - g0.labY) < 1).map(t => ({ t, x: +t.getAttribute('x') }));
      return { svg, g, lt, hit, g0, ticks };
    });

    // read-out panel
    const box = el('div', 'att-scrub');
    const prompt = el('p', 'as-prompt'); prompt.innerHTML = '<span class="as-hand" aria-hidden="true">↔</span> ' + T.prompt;
    const range = el('input', 'as-range'); range.type = 'range'; range.min = Y0; range.max = Y1; range.step = 1; range.setAttribute('aria-label', T.range);
    const chips = el('div', 'as-chips');
    // milestone chips: the years the chart itself annotates
    const ann = svgs[0] ? [...svgs[0].querySelectorAll(':scope > text')].filter(t => +t.getAttribute('y') < G.top - 8 && t.textContent.trim()) : [];
    const chipYears = [];
    ann.forEach(t => {
      const x = +t.getAttribute('x'), a = t.getAttribute('text-anchor');
      let best = 0, bd = 1e9;
      G.xs.forEach((xx, i) => { const d = Math.abs(xx - x); if (d < bd) { bd = d; best = i; } });
      let y = FIRST + best;
      if (a === 'start' && x > G.xs[best]) y = FIRST + best; // starts just right of its year
      y = Math.max(Y0, Math.min(Y1, y));
      if (!chipYears.some(c => c.y === y)) chipYears.push({ y, label: t.textContent.trim() });
    });
    chipYears.sort((p, q) => p.y - q.y).forEach(c => {
      const b = el('button', 'as-chip', String(c.y)); b.type = 'button'; b.dataset.y = c.y; b.title = c.label; b.setAttribute('aria-label', c.y + ': ' + c.label);
      chips.append(b);
    });
    const read = el('div', 'as-read'); read.setAttribute('aria-live', 'polite');
    const head = el('div', 'as-rhead');
    const yearEl = el('div', 'as-year');
    const sureEl = el('div', 'as-sure');
    head.append(yearEl, sureEl);
    const stack = el('div', 'as-stack'); stack.setAttribute('aria-hidden', 'true');
    const segs = G.bands.map(b => { const s = el('span'); s.style.background = b.fill; stack.append(s); return s; });
    const list = el('ul', 'as-shares');
    const ctx = el('p', 'as-ctx');
    read.append(head, stack, list, ctx);
    box.append(prompt, range, chips, read);
    wrap.after(box);

    let cur = null;
    const set = (y, opts) => {
      y = Math.max(Y0, Math.min(Y1, Math.round(y)));
      if (y === cur && !(opts && opts.force)) return;
      cur = y;
      range.value = y;
      range.style.setProperty('--p', ((y - Y0) / (Y1 - Y0) * 100).toFixed(2) + '%');
      heads.forEach(h => {
        const x = h.g0.xs[y - FIRST];
        h.g.style.transform = 'translate(' + x.toFixed(1) + 'px,0)';
        h.lt.textContent = y;
        h.ticks.forEach(k => k.t.classList.toggle('as-dim', Math.abs(k.x - x) < h.g0.labFs * 3.4));
      });
      chips.querySelectorAll('.as-chip').forEach(c => c.classList.toggle('on', +c.dataset.y === y));
      const sh = shares(y);
      sh.forEach((s, k) => { segs[k].style.width = s.pct.toFixed(2) + '%'; });
      yearEl.innerHTML = '<span class="as-ylab">' + T.year + '</span> ' + y;
      const ev = evFor(y);
      sureEl.innerHTML = ev.label ? '<i style="background:' + ev.c + '"></i>' + T.sure + ': ' + ev.label : '';
      list.textContent = '';
      sh.filter(s => s.pct >= 0.5).sort((p, q) => q.pct - p.pct).forEach(s => {
        const li = el('li'); li.innerHTML = '<i style="background:' + s.fill + '"></i><span class="as-n"></span><b>~' + Math.round(s.pct) + '%</b>';
        li.querySelector('.as-n').textContent = short(s.name);
        list.append(li);
      });
      ctx.textContent = ctxFor(y);
    };
    range.addEventListener('input', () => { set(+range.value); box.classList.add('used'); });
    chips.addEventListener('click', e => { const b = e.target.closest('.as-chip'); if (b) { set(+b.dataset.y); box.classList.add('used'); } });
    heads.forEach(h => {
      const yAt = ev => {
        const pt = h.svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
        const m = h.svg.getScreenCTM(); if (!m) return cur;
        const p = pt.matrixTransform(m.inverse());
        return FIRST + (p.x - h.g0.xs[0]) / h.g0.step;
      };
      let drag = false, sx = 0, sy = 0, decided = false;
      h.hit.addEventListener('pointerdown', ev => { drag = true; decided = ev.pointerType === 'mouse'; sx = ev.clientX; sy = ev.clientY; set(yAt(ev)); box.classList.add('used'); if (decided) h.hit.setPointerCapture(ev.pointerId); });
      h.hit.addEventListener('pointermove', ev => {
        if (!drag) return;
        if (!decided) { if (Math.abs(ev.clientX - sx) > 6 && Math.abs(ev.clientX - sx) > Math.abs(ev.clientY - sy)) { decided = true; try { h.hit.setPointerCapture(ev.pointerId); } catch (e) {} } else if (Math.abs(ev.clientY - sy) > 6) { drag = false; return; } else return; }
        set(yAt(ev));
      });
      const end = () => { drag = false; };
      h.hit.addEventListener('pointerup', end); h.hit.addEventListener('pointercancel', end);
    });
    set(Y1, { force: true });
  }

  // ---------- 2) cost per kg to orbit ----------
  document.querySelectorAll('.ck').forEach(ck => {
    const nl = ck.dataset.lang === 'nl';
    const fmt = v => '$' + v.toLocaleString(nl ? 'nl-NL' : 'en-US');
    const rows = [...ck.querySelectorAll('.ck-row')];
    const detail = ck.querySelector('.ck-detail');
    const scale = ck.querySelector('.ck-scale');
    const f9 = rows.find(r => r.dataset.k === 'f9');
    const f9v = f9 ? +f9.dataset.v : 0;
    const L = nl ? { full: 'Lineaire schaal: 0 tot ', zoom: 'Ingezoomd, lineaire schaal: 0 tot ', per: ' per kilo', less: (a) => 'ongeveer ' + a + '× minder per kilo dan Falcon 9' }
                 : { full: 'Linear scale: 0 to ', zoom: 'Zoomed in, linear scale: 0 to ', per: ' per kg', less: (a) => 'about ' + a + '× less per kg than Falcon 9' };
    let mode = 'full';
    const paint = () => {
      const vis = rows.filter(r => mode === 'full' || !r.classList.contains('ck-old'));
      const max = Math.max(...vis.map(r => +r.dataset.v));
      rows.forEach(r => {
        const hide = mode === 'zoom' && r.classList.contains('ck-old');
        r.classList.toggle('ck-gone', hide);
        r.inert = hide; r.setAttribute('aria-hidden', hide ? 'true' : 'false');
        const bar = r.querySelector('.ck-bar');
        bar.style.setProperty('--w', (+r.dataset.v / max * 100).toFixed(3) + '%');
        if (r.dataset.lo) bar.style.setProperty('--lw', (+r.dataset.lo / max * 100).toFixed(3) + '%');
      });
      ck.classList.toggle('ck-zoom', mode === 'zoom');
      scale.textContent = (mode === 'zoom' ? L.zoom : L.full) + fmt(max) + L.per;
      ck.querySelectorAll('.ck-toggle button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      const sel = ck.querySelector('.ck-row.sel');
      if (sel && sel.classList.contains('ck-gone')) pick(null);
    };
    const pick = r => {
      rows.forEach(x => x.classList.toggle('sel', x === r));
      if (!r) return;
      const name = r.querySelector('.ck-name').firstChild.textContent.trim();
      const val = r.querySelector('.ck-val').textContent.trim();
      let extra = '';
      if (r.classList.contains('ck-proj') && f9v) {
        const hi = +r.dataset.v, lo = +(r.dataset.lo || hi);
        const a = Math.round(f9v / hi), b = Math.round(f9v / lo);
        extra = ' (' + L.less(a === b ? String(a) : a + '–' + b) + ')';
      }
      detail.innerHTML = '<b></b> <span class="ck-dv"></span> <span class="ck-dn"></span>';
      detail.querySelector('b').textContent = name;
      detail.querySelector('.ck-dv').textContent = val + '/kg' + extra;
      detail.querySelector('.ck-dn').textContent = r.dataset.note;
      ck.classList.add('ck-has-sel');
    };
    ck.querySelectorAll('.ck-toggle button').forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; paint(); }));
    rows.forEach(r => {
      const hit = r.querySelector('.ck-hit');
      hit.addEventListener('click', () => pick(r));
      hit.addEventListener('focus', () => pick(r));
      r.addEventListener('mouseenter', () => { if (window.matchMedia('(hover: hover)').matches) pick(r); });
    });
    paint();
  });
})();
