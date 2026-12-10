// Oma kursori: valkoinen pallo, joka seuraa hiirtä ja kasvaa linkkien päällä.
// Vain tarkalla osoittimella (hiiri, kosketuslevy); ei puhelimilla eikä jos liikettä on vähennetty.
(() => {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dot = document.createElement('div');
  dot.className = 'cursor';
  dot.setAttribute('aria-hidden', 'true');
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(dot));
  document.documentElement.classList.add('has-cursor');
  // Kuparinen jälki pallon perässä
  const trail = reduce ? [] : Array.from({ length: 3 }, () => { const t = document.createElement('div'); t.className = 'cursor-trail'; t.setAttribute('aria-hidden', 'true'); return { el: t, x: -100, y: -100 }; });
  document.addEventListener('DOMContentLoaded', () => trail.forEach((t) => document.body.appendChild(t.el)));
  let x = -100, y = -100;
  addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    // Pallo siirretään heti tapahtumassa ilman pehmennystä, jotta se pysyy hiiren mukana
    dot.style.transform = `translate(${x}px, ${y}px)`;
    dot.classList.add('on'); trail.forEach((t) => t.el.classList.add('on'));
    dot.classList.toggle('big', !!e.target.closest('a,button,.ref'));
    dot.style.display = e.target.closest('input,textarea') ? 'none' : '';
  }, { passive: true });
  document.addEventListener('pointerleave', () => { dot.classList.remove('on'); trail.forEach((t) => t.el.classList.remove('on')); });
  (function loop() {
    // Vain keltainen jälki seuraa pehmeästi perässä
    let px = x, py = y;
    trail.forEach((t, i) => {
      t.x += (px - t.x) * 0.35; t.y += (py - t.y) * 0.35; px = t.x; py = t.y;
      t.el.style.transform = `translate(${t.x}px, ${t.y}px) scale(${1 - i * 0.13})`;
    });
    requestAnimationFrame(loop);
  })();
})();
