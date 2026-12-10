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
  let x = -100, y = -100, cx = x, cy = y;
  addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    dot.classList.add('on');
    dot.classList.toggle('big', !!e.target.closest('a,button,.ref'));
    dot.style.display = e.target.closest('input,textarea') ? 'none' : '';
  }, { passive: true });
  document.addEventListener('pointerleave', () => dot.classList.remove('on'));
  (function loop() {
    const k = reduce ? 1 : 0.25;
    cx += (x - cx) * k; cy += (y - cy) * k;
    dot.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(loop);
  })();
})();
