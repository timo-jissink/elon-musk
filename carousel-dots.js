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

// v15.3.0 preview: swipe-hint bubble sits near the seam between photo 1 and photo 2 (a little off-centre, ~60% down),
// and while idle it tugs the row: the bubble shoots ~38px left with a quick snap, the photos trail a beat behind ~20px.
// The idle hint runs only while the row is on screen, and stops for good on the first touch, pointerdown, wheel or swipe.
(() => {
  const groups = [...document.querySelectorAll('.figs:not(.single)')].filter(g => g.querySelectorAll(':scope > figure').length > 1);
  const phone = window.matchMedia('(max-width:640px)');
  const place = (g, hint) => {
    const f1 = g.querySelector(':scope > figure'), f2 = f1 && f1.nextElementSibling;
    const img = f1 && f1.querySelector('img');
    if (!f1 || !f2 || !img || !phone.matches) return;
    const seam = (f1.offsetLeft + f1.offsetWidth + f2.offsetLeft) / 2;
    const bw = hint.querySelector('.sh-bubble').offsetWidth || 27;
    // off-centre: the bubble's centre sits ~7px left of the seam, so it reads as resting on photo 1 and reaching into photo 2
    hint.style.setProperty('--sh-x', (seam - bw / 2 - 7).toFixed(1) + 'px');
    hint.style.setProperty('--sh-y', (f1.offsetTop + img.offsetTop + img.offsetHeight * 0.6 - bw / 2).toFixed(1) + 'px');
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
    const stop = () => {
      if (g.classList.contains('swipe-used')) return;
      g.classList.add('swipe-used'); g.classList.remove('sh-on');
      ['touchstart', 'pointerdown', 'wheel'].forEach(t => g.removeEventListener(t, stop));
      g.removeEventListener('scroll', onScroll);
      if (io) io.disconnect();
    };
    const onScroll = () => { if (g.scrollLeft > 2) stop(); };
    ['touchstart', 'pointerdown', 'wheel'].forEach(t => g.addEventListener(t, stop, { passive: true }));
    g.addEventListener('scroll', onScroll, { passive: true });
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
      es.forEach(e => { if (!g.classList.contains('swipe-used')) g.classList.toggle('sh-on', e.intersectionRatio >= 0.6); });
    }, { threshold: [0, 0.6] }) : null;
    if (io) io.observe(g); else g.classList.add('sh-on');
  }
})();
