// Pienet efektit: otsikoiden kokoaminen, kello, ruudukko/lista ja raahattava viesti-ikkuna.
(() => {
  const EN = document.documentElement.lang === 'en'; // englanninkielinen versio (/en/)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ready = (fn) => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn();
  ready(() => {
    // 1) Otsikot nousevat esiin sana kerrallaan
    if (!reduce && 'IntersectionObserver' in window) {
      // Vain etusivun ensimmäinen osio-otsikko, ettei sama efekti toistu joka osiossa
      const first = document.body.classList.contains('subpage') ? null : document.querySelector('h2:not(.sr):not(.ref h2)');
      const heads = first ? [first] : [];
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { threshold: 0.3 });
      heads.forEach((h) => {
        if (h.children.length) return; // ei pilkota otsikoita, joissa on muita elementtejä
        if (h.getBoundingClientRect().top < innerHeight) return; // heti näkyvä otsikko näytetään suoraan (nopeampi LCP)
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
    const tick = () => { const d = new Date(); clocks.forEach((c) => { c.textContent = EN ? fmt.format(d).replace('.', ':') : 'klo ' + fmt.format(d); c.setAttribute('datetime', d.toISOString()); }); };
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
      const body = form.querySelector('#mf-body');
      let anim = null;
      min.addEventListener('click', () => {
        // Sisältö kutistuu otsikkopalkkiin ja avautuu siitä takaisin (sama reitti molempiin suuntiin).
        // Animaatio alkaa nykyisestä korkeudesta, joten nopea uusi painallus kääntää sen kesken.
        const from = body.getBoundingClientRect().height;
        if (anim) anim.cancel();
        const small = form.classList.toggle('min');
        if (!reduce && body.animate) {
          body.style.display = 'block';
          const to = small ? 0 : body.scrollHeight;
          anim = body.animate(
            [{ height: from + 'px', opacity: small ? 1 : 0 }, { height: to + 'px', opacity: small ? 0 : 1 }],
            { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }
          );
          body.style.overflow = 'hidden';
          anim.onfinish = () => { body.style.display = ''; body.style.overflow = ''; anim = null; };
        }
        min.setAttribute('aria-expanded', String(!small));
        min.textContent = small ? '+' : '–';
        min.setAttribute('aria-label', small ? (EN ? 'Open message window' : 'Avaa viesti-ikkuna') : (EN ? 'Minimise message window' : 'Pienennä viesti-ikkuna'));
      });
      if (matchMedia('(hover:hover) and (pointer:fine) and (min-width:801px)').matches) {
        document.documentElement.classList.add('has-drag');
        const grip = form.querySelector('.mf-grip');
        grip.title = EN ? 'Drag to move, double-click to reset' : 'Raahaa siirtääksesi, tuplaklikkaa palauttaaksesi';
        let sx = 0, sy = 0, ox = 0, oy = 0, dx = 0, dy = 0, r0 = null, raf = 0;
        let vx = 0, vy = 0, lt = 0, lx = 0, ly = 0;
        const set = () => { form.style.transform = `translate(${dx}px, ${dy}px)`; };
        // Reunoilla vastus kasvaa vähitellen (rubber band), ei kovaa pysähdystä
        const band = (o, d) => (o * d * 0.55) / (d + 0.55 * Math.abs(o));
        const soft = (v, lo, hi, d) => v < lo ? lo - band(lo - v, d) : v > hi ? hi + band(v - hi, d) : v;
        const bounds = () => [ox - r0.left, ox + innerWidth - r0.right, oy - r0.top + 70, oy + innerHeight - r0.top - 60];
        // Kriittisesti vaimennettu jousi (ei ylitystä), alkaa nykyisestä paikasta ja nopeudesta
        const springTo = (tx, ty) => {
          cancelAnimationFrame(raf);
          if (matchMedia('(prefers-reduced-motion: reduce)').matches) { dx = tx; dy = ty; vx = vy = 0; set(); return; }
          const w = (2 * Math.PI) / 0.4; let prev = performance.now();
          const step = (now) => {
            const t = Math.min((now - prev) / 1000, 0.032); prev = now;
            vx += (-w * w * (dx - tx) - 2 * w * vx) * t; vy += (-w * w * (dy - ty) - 2 * w * vy) * t;
            dx += vx * t; dy += vy * t; set();
            if (Math.hypot(dx - tx, dy - ty) > 0.3 || Math.hypot(vx, vy) > 5) raf = requestAnimationFrame(step);
            else { dx = tx; dy = ty; vx = vy = 0; set(); }
          };
          raf = requestAnimationFrame(step);
        };
        grip.addEventListener('pointerdown', (e) => {
          cancelAnimationFrame(raf);
          sx = e.clientX; sy = e.clientY; ox = dx; oy = dy; r0 = form.getBoundingClientRect();
          lt = e.timeStamp; lx = e.clientX; ly = e.clientY; vx = vy = 0;
          grip.setPointerCapture(e.pointerId); form.classList.add('dragging');
        });
        grip.addEventListener('pointermove', (e) => {
          if (!form.classList.contains('dragging')) return;
          const dt = Math.max(e.timeStamp - lt, 1) / 1000;
          vx = (e.clientX - lx) / dt; vy = (e.clientY - ly) / dt; lt = e.timeStamp; lx = e.clientX; ly = e.clientY;
          const [x0, x1, y0, y1] = bounds();
          dx = soft(ox + e.clientX - sx, x0, x1, innerWidth);
          dy = soft(oy + e.clientY - sy, y0, y1, innerHeight);
          set();
        });
        const end = () => {
          if (!form.classList.contains('dragging')) return;
          form.classList.remove('dragging');
          const [x0, x1, y0, y1] = bounds();
          springTo(Math.min(Math.max(dx, x0), x1), Math.min(Math.max(dy, y0), y1));
        };
        grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
        grip.addEventListener('dblclick', () => { vx = vy = 0; springTo(0, 0); });
      }
    }
  });
})();

// Piilota 3D-napit, kun viestilomake on näkyvissä, ettei nappi peitä kenttiä
{
  const dock = document.querySelector('.dock'), mf = document.querySelector('.mailform');
  if (dock && mf) new IntersectionObserver(([e]) => dock.classList.toggle('away', e.isIntersecting)).observe(mf);
}

// Työmme-kortit: kallistettu selainikkuna kääntyy suoraksi, kun se nousee näkyviin (--t 1 → 0).
(() => {
  const cards = [...document.querySelectorAll('.sc')];
  if (!cards.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let raf = 0;
  const update = () => {
    raf = 0;
    const h = innerHeight;
    for (const c of cards) {
      const r = c.getBoundingClientRect();
      // 1 kun kortin yläreuna on ruudun alareunassa, 0 kun se on noussut 40 % ruudusta
      const t = Math.min(1, Math.max(0, (r.top - h * 0.55) / (h * 0.45)));
      c.style.setProperty('--t', t.toFixed(3));
    }
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  update();
})();

// Kalentio-kuva puhelimella: ilmoitus liukuu esiin, kun kuva tulee näkyviin
{
  const fig = document.querySelector('.kfig');
  if (fig) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { fig.classList.add('in'); io.disconnect(); } }, { threshold: 0.6 }).observe(fig);
}

// Työmme-kortit: vie hiiri kortin päälle, niin koko sivusto vierii ikkunassa ylhäältä alas
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  for (const view of document.querySelectorAll('.sc-view[data-full]')) {
    // Etusivulla kortti on linkki, Työmme-sivulla artikkeli, jonka sisällä on linkki
    const link = view.closest('a') || view.closest('.ref');
    let full = null;
    const go = () => {
      if (!full) {
        full = new Image();
        full.className = 'sc-full';
        full.alt = '';
        full.decoding = 'async';
        full.src = view.dataset.full;
        view.appendChild(full);
        full.addEventListener('load', () => { view.classList.add('ready'); if (link.matches(':hover, :focus-within')) go(); }, { once: true });
        return;
      }
      if (!full.complete) return;
      const dist = full.offsetHeight - view.offsetHeight;
      view.style.setProperty('--dur', Math.max(3, dist / 220).toFixed(1) + 's'); // tasainen nopeus
      full.style.transform = `translateY(${-dist}px)`;
    };
    const back = () => {
      if (!full) return;
      view.style.setProperty('--dur', '.9s');
      full.style.transform = 'translateY(0)';
    };
    link.addEventListener('pointerenter', go);
    link.addEventListener('pointerleave', back);
    link.addEventListener('focusin', go);
    link.addEventListener('focusout', back);
  }
}

/* Hintakortit ja lomake antavat koneelle vauhtia (ww:boost, kuunnellaan app.js:ssä).
   "Pyydä tarjous" täyttää lomakkeen aiheen valitulla paketilla. */
{
  const boost = (v) => dispatchEvent(new CustomEvent('ww:boost', { detail: v }));
  document.querySelectorAll('.prices li').forEach((li) => {
    li.addEventListener('pointerenter', () => boost(li.classList.contains('featured') ? 0.6 : 0.4));
  });
  document.querySelectorAll('.prices .pick').forEach((a) => {
    a.addEventListener('click', () => {
      const f = document.querySelector('.mailform [name="aihe"]');
      if (!f) return;
      f.value = a.dataset.subject;
      boost(0.8);
      // Kohdistus vasta vierityksen jälkeen, ettei selain hyppää kesken
      setTimeout(() => document.querySelector('.mailform [name="nimi"]')?.focus({ preventScroll: true }), 700);
    });
  });
  const form = document.querySelector('.mailform');
  if (form) {
    form.addEventListener('input', () => boost(0.35));
    form.addEventListener('submit', () => boost(1));
  }
}

/* Vieritystarina: --p = kuinka pitkälle osion läpi on vieritetty (0…1). Vähennetyssä liikkeessä CSS näyttää lopputilan. */
{
  const story = document.querySelector('.story');
  const pin = story?.querySelector('.st-pin');
  if (story && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // --p liukuu vierityksen perässä (ei hypi hiiren rullan askelten mukana). Silmukka pysähtyy, kun arvo on perillä.
    let raf = 0, cur = -1, target = 0;
    const read = () => {
      const r = story.getBoundingClientRect();
      target = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    };
    const set = () => {
      raf = 0;
      cur = cur < 0 ? target : cur + (target - cur) * 0.16;
      if (Math.abs(target - cur) < 0.0005) cur = target;
      pin.style.setProperty('--p', cur.toFixed(4));
      if (cur !== target) raf = requestAnimationFrame(set);
    };
    const ask = () => { read(); if (!raf) raf = requestAnimationFrame(set); };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    read(); set();
  }
}
