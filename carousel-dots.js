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
