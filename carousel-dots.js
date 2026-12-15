// Round 50b: dots under phone photo swipe rows
(() => {
  const groups = [...document.querySelectorAll('.figs:not(.single)')].filter(g => g.querySelectorAll(':scope > figure').length > 1);
  const all = [];
  for (const g of groups) {
    const figs = [...g.querySelectorAll(':scope > figure')];
    const dots = document.createElement('div');
    dots.className = 'fig-dots';
    dots.setAttribute('aria-hidden', 'true');
    figs.forEach((_, i) => { const d = document.createElement('span'); if (i === 0) d.className = 'on'; dots.appendChild(d); });
    g.after(dots);
    const update = () => {
      const mid = g.scrollLeft + g.clientWidth / 2;
      let best = 0, bd = Infinity;
      figs.forEach((f, i) => { const c = f.offsetLeft - g.offsetLeft + f.offsetWidth / 2; const d = Math.abs(c - mid); if (d < bd) { bd = d; best = i; } });
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i === best));
    };
    g.addEventListener('scroll', update, { passive: true });
    all.push(update);
  }
  window.addEventListener('resize', () => all.forEach(u => u()), { passive: true });
})();
