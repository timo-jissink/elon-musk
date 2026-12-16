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

// Round 50g preview: soft swipe-hint bubble on the bottom-right of the FIRST photo of each phone swipe row.
// It lives inside that figure, so it scrolls away with the picture's corner when the reader swipes.
(() => {
  const groups = [...document.querySelectorAll('.figs:not(.single)')].filter(g => g.querySelectorAll(':scope > figure').length > 1);
  for (const g of groups) {
    const fig = g.querySelector(':scope > figure');
    const img = fig && fig.querySelector('img');
    if (!img || fig.querySelector('.swipe-hint')) continue;
    const wrap = document.createElement('span');
    wrap.className = 'swipe-imgwrap';
    img.before(wrap);
    wrap.appendChild(img);
    const hint = document.createElement('span');
    hint.className = 'swipe-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.innerHTML = '<i class="sh-bubble"></i><i class="sh-lines"></i>';
    wrap.appendChild(hint);
  }
})();

// Round 50l preview: stop a row's idle hint animation once the reader has swiped that row.
(() => {
  const groups = [...document.querySelectorAll('.figs:not(.single)')].filter(g => g.querySelector('.swipe-hint'));
  for (const g of groups) {
    const onScroll = () => {
      if (g.scrollLeft > 12) { g.classList.add('swipe-used'); g.removeEventListener('scroll', onScroll); }
    };
    g.addEventListener('scroll', onScroll, { passive: true });
  }
})();
