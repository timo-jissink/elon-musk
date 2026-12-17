// Round 50d: thin progress bar inside the bottom edge of phone photo swipe rows (replaces the dots)
(() => {
  const groups = [...document.querySelectorAll('.figs:not(.single)')].filter(g => g.querySelectorAll(':scope > figure').length > 1);
  const all = [];
  for (const g of groups) {
    const bar = document.createElement('div');
    bar.className = 'fig-progress';
    bar.setAttribute('aria-hidden', 'true');
    const fill = document.createElement('span');
    bar.appendChild(fill);
    g.after(bar);
    const update = () => {
      const max = g.scrollWidth - g.clientWidth;
      const frac = g.clientWidth / g.scrollWidth;
      const p = max > 0 ? g.scrollLeft / max : 0;
      fill.style.width = (frac * 100).toFixed(1) + '%';
      fill.style.left = (p * (1 - frac) * 100).toFixed(1) + '%';
    };
    g.addEventListener('scroll', update, { passive: true });
    all.push(update);
  }
  const upd = () => all.forEach(u => u());
  window.addEventListener('resize', upd, { passive: true });
  window.addEventListener('load', upd);
  upd();
})();

// v15.3.1 preview: swipe-hint bubble near the bottom edge of photo 1, just left of the seam with photo 2 (not dead-centre),
// so it stays clear of the subject. Idle: lead-and-follow tug (bubble leads, photos trail) for 3 cycles, then a still hint.
// On swipe the bubble flies off left ~2.1x as fast as the photos and fades out well before photo 2 settles, then stays gone.
(() => {
  const groups = [...document.querySelectorAll('.figs:not(.single)')].filter(g => g.querySelectorAll(':scope > figure').length > 1);
  const phone = window.matchMedia('(max-width:640px)');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const FLY = 1.1;      // extra leftward travel per px scrolled, on top of photo 1's own movement
  const FADE = 0.28;    // fully faded after 28% of photo 1's width
  const place = (g, hint) => {
    const f1 = g.querySelector(':scope > figure'), f2 = f1 && f1.nextElementSibling;
    const img = f1 && f1.querySelector('img');
    if (!f1 || !f2 || !img || !phone.matches) return;
    const seam = (f1.offsetLeft + f1.offsetWidth + f2.offsetLeft) / 2;
    const bub = hint.querySelector('.sh-bubble');
    const bw = bub.offsetWidth || 28;
    // bubble centre ~20px left of the seam: it rests on photo 1 while its speed lines reach across into photo 2
    hint.style.setProperty('--sh-x', (seam - bw / 2 - 20).toFixed(1) + 'px');
    // bottom of the bubble ~9px above the photo's bottom edge
    hint.style.setProperty('--sh-y', (f1.offsetTop + img.offsetTop + img.offsetHeight - bw - 9).toFixed(1) + 'px');
  };
  for (const g of groups) {
    if (g.querySelector(':scope > .swipe-hint')) continue;
    const hint = document.createElement('span');
    hint.className = 'swipe-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.innerHTML = '<i class="sh-bubble"></i><i class="sh-lines"></i>';
    g.appendChild(hint);
    const doPlace = () => place(g, hint);
    doPlace();
    const img = g.querySelector(':scope > figure img');
    if (img && !img.complete) img.addEventListener('load', doPlace, { once: true });
    window.addEventListener('resize', doPlace, { passive: true });
    window.addEventListener('load', doPlace);
    let io = null;
    const stop = () => {
      if (g.classList.contains('swipe-used')) return;
      g.classList.add('swipe-used'); g.classList.remove('sh-on');
      ['touchstart', 'pointerdown', 'wheel'].forEach(t => g.removeEventListener(t, stop));
      if (io) io.disconnect();
    };
    // fly-off: scroll-linked, so it tracks the finger 1:1 and is always ahead of photo 1
    const fly = () => {
      if (g.classList.contains('sh-gone')) return;
      const sl = g.scrollLeft;
      if (sl > 2) stop();
      const f1 = g.querySelector(':scope > figure');
      const w = (f1 && f1.offsetWidth) || g.clientWidth;
      const op = Math.max(0, 1 - sl / (w * FADE));
      hint.style.translate = reduce.matches ? '0 0' : (-sl * FLY).toFixed(1) + 'px 0';
      hint.style.opacity = reduce.matches ? (sl > 2 ? '0' : '') : op.toFixed(3);
      hint.querySelector('.sh-lines').style.scale = reduce.matches ? '' : (1 + Math.min(1.4, sl / 60)).toFixed(2) + ' 1';
      if (op === 0 || (reduce.matches && sl > 2)) g.classList.add('sh-gone'); // served its purpose; stays gone
    };
    ['touchstart', 'pointerdown', 'wheel'].forEach(t => g.addEventListener(t, stop, { passive: true }));
    g.addEventListener('scroll', fly, { passive: true });
    hint.addEventListener('animationend', e => { if (e.animationName === 'sh-lead') { g.classList.add('sh-done'); g.classList.remove('sh-on'); if (io) io.disconnect(); } });
    io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
      es.forEach(e => { if (!g.classList.contains('swipe-used') && !g.classList.contains('sh-done')) g.classList.toggle('sh-on', e.intersectionRatio >= 0.6); });
    }, { threshold: [0, 0.6] }) : null;
    if (io) io.observe(g); else g.classList.add('sh-on');
  }
})();
