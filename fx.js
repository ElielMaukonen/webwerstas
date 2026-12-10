// Pienet efektit: otsikoiden kokoaminen, kello, ruudukko/lista ja raahattava viesti-ikkuna.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ready = (fn) => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn();
  ready(() => {
    // 1) Otsikot nousevat esiin sana kerrallaan
    if (!reduce && 'IntersectionObserver' in window) {
      const heads = document.querySelectorAll('h2:not(.sr):not(.ref h2), .subpage h1');
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { threshold: 0.3 });
      heads.forEach((h) => {
        if (h.children.length) return; // ei pilkota otsikoita, joissa on muita elementtejä
        const label = h.textContent.replace(/\u00ad/g, '');
        h.setAttribute('aria-label', label);
        h.innerHTML = label.split(' ').map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
        h.classList.add('split');
        io.observe(h);
      });
    }
    // 2) Kello Helsingin ajassa
    const clocks = document.querySelectorAll('[data-clock]');
    const fmt = new Intl.DateTimeFormat('fi-FI', { timeZone: 'Europe/Helsinki', hour: '2-digit', minute: '2-digit' });
    const tick = () => { const d = new Date(); clocks.forEach((c) => { c.textContent = 'klo ' + fmt.format(d); c.setAttribute('datetime', d.toISOString()); }); };
    if (clocks.length) { tick(); setInterval(tick, 30000); }
    // Käsinkirjoitettu merkintä koskee vain aloitusnäkymää
    const scr = document.querySelector('.scribble');
    if (scr) addEventListener('scroll', () => scr.classList.toggle('gone', scrollY > innerHeight * 0.3), { passive: true });
    // 3) Työmme: ruudukko- ja listanäkymä
    const refs = document.querySelector('.refs');
    document.querySelectorAll('.viewtoggle button').forEach((b) => b.addEventListener('click', () => {
      refs.classList.toggle('list', b.dataset.view === 'list');
      document.querySelectorAll('.viewtoggle button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    }));
    // 4) Viesti-ikkuna: pienennä ja raahaa (vain hiirellä isolla näytöllä)
    const form = document.querySelector('.mailform');
    if (form) {
      const min = form.querySelector('.mf-min');
      min.addEventListener('click', () => {
        const small = form.classList.toggle('min');
        min.setAttribute('aria-expanded', String(!small));
        min.textContent = small ? '+' : '–';
        min.setAttribute('aria-label', small ? 'Avaa viesti-ikkuna' : 'Pienennä viesti-ikkuna');
      });
      if (matchMedia('(hover:hover) and (pointer:fine) and (min-width:801px)').matches) {
        document.documentElement.classList.add('has-drag');
        const grip = form.querySelector('.mf-grip');
        grip.title = 'Raahaa siirtääksesi, tuplaklikkaa palauttaaksesi';
        let sx = 0, sy = 0, ox = 0, oy = 0, dx = 0, dy = 0, r0 = null;
        grip.addEventListener('pointerdown', (e) => {
          sx = e.clientX; sy = e.clientY; ox = dx; oy = dy; r0 = form.getBoundingClientRect();
          grip.setPointerCapture(e.pointerId); form.classList.add('dragging');
        });
        grip.addEventListener('pointermove', (e) => {
          if (!form.classList.contains('dragging')) return;
          const nx = ox + e.clientX - sx, ny = oy + e.clientY - sy;
          // pidetään ikkuna näkyvissä
          dx = Math.min(Math.max(nx, ox - r0.left), ox + innerWidth - r0.right);
          dy = Math.min(Math.max(ny, oy - r0.top + 70), oy + innerHeight - r0.top - 60);
          form.style.transform = `translate(${dx}px, ${dy}px)`;
        });
        const end = () => form.classList.remove('dragging');
        grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
        grip.addEventListener('dblclick', () => { dx = dy = 0; form.style.transform = ''; });
      }
    }
  });
})();
