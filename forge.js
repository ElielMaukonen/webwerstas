// Seppä takoo nettisivua: käsin piirretyn näköinen SVG-kuva, joka korvaa entisen rataskoneen.
// Seppä hakkaa vasaralla hehkuvaa palaa alasimella, ja jokaisella iskulla näytölle ilmestyy uusi osa
// sivusta. Mitä alemmas sivua vierität, sitä valmiimpi sivu on. Ei kolmannen osapuolen kirjastoja.
(() => {
  const EN = document.documentElement.lang === 'en';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = () => matchMedia('(max-width: 800px)').matches;
  const NS = 'http://www.w3.org/2000/svg';

  // Viivat: musta, pyöreät päät. "Käsinpiirretty" heilunta tulee SVG-suodattimesta (#wob).
  const ink = 'fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
  const paper = 'fill="#fff" stroke="#000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
  const thin = 'fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round"';

  const svg = `
<svg viewBox="0 0 640 420" role="img" aria-label="${EN ? 'A blacksmith hammers a website into shape on an anvil' : 'Seppä takoo nettisivua valmiiksi alasimella'}">
  <defs>
    <filter id="wob" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="1"/>
      <feDisplacementMap in="SourceGraphic" scale="3.2"/>
    </filter>
  </defs>
  <g filter="url(#wob)">
    <!-- Lattia -->
    <path d="M20 382 Q160 378 320 383 T620 380" ${ink}/>
    <path d="M60 392 l24 0 M140 394 l40 0 M420 393 l30 0 M520 391 l50 0" ${thin}/>

    <!-- Ahjo taustalla: tiilet ja liekki -->
    <g class="fg-furnace">
      <path d="M70 382 L70 170 L60 170 L60 150 L178 150 L178 170 L168 170 L168 382" ${paper}/>
      <path d="M96 150 L96 40 L142 40 L142 150" ${paper}/>
      <path d="M70 210 L168 210 M70 250 L100 250 M140 250 L168 250 M96 60 L142 60 M96 95 L142 95 M119 60 L119 95 M110 120 L110 150" ${thin}/>
      <path d="M92 382 L92 300 Q92 262 119 262 Q146 262 146 300 L146 382" fill="#111" stroke="#000" stroke-width="2.6"/>
      <path class="fg-flame" d="M104 380 Q98 340 112 318 Q114 336 122 330 Q118 304 132 290 Q134 318 140 330 Q148 352 136 380 Z" fill="#fedf6a" stroke="#000" stroke-width="2"/>
    </g>

    <!-- Alasin -->
    <g class="fg-anvil">
      <path d="M196 262 Q236 248 266 248 L480 248 L480 276 L448 280 Q428 294 430 318 L452 336 L300 336 L322 318 Q324 294 302 280 L266 276 Q232 272 196 262 Z" ${paper}/>
      <path d="M312 336 L440 336 L462 382 L290 382 Z" ${paper}/>
      <path d="M336 296 l12 -12 M352 300 l16 -16 M372 302 l16 -16 M392 300 l14 -14 M330 366 l10 -10 M350 370 l14 -14 M372 372 l16 -16 M396 372 l14 -14" ${thin}/>
    </g>

    <!-- Hehkuva pala, jota seppä takoo -->
    <rect class="fg-hot" x="418" y="238" width="28" height="10" rx="2" fill="#fedf6a" stroke="#000" stroke-width="2.2"/>

    <!-- Näyttö alasimen päällä: sivu rakentuu tähän -->
    <g class="fg-monitor">
      <path d="M326 248 L322 234 L364 234 L360 248" ${paper}/>
      <rect x="262" y="120" width="162" height="114" rx="8" ${paper}/>
      <rect x="272" y="130" width="142" height="92" rx="3" fill="#fff" stroke="#000" stroke-width="2"/>
      <g class="fg-screen">
        <rect class="fg-cur" x="280" y="139" width="2" height="9" fill="#000"/>
        <g data-s="1"><rect x="272" y="130" width="142" height="10" fill="#ececec" stroke="#000" stroke-width="1.4"/><circle cx="279" cy="135" r="2" fill="#000"/><circle cx="286" cy="135" r="2" fill="#fff" stroke="#000" stroke-width="1"/><circle cx="293" cy="135" r="2" fill="#fedf6a" stroke="#000" stroke-width="1"/></g>
        <g data-s="2"><rect x="279" y="145" width="20" height="5" fill="#000"/><path d="M360 148 h10 M376 148 h10 M392 148 h12" ${thin}/></g>
        <g data-s="3"><rect x="277" y="155" width="132" height="30" rx="2" fill="#fedf6a" stroke="#000" stroke-width="1.6"/></g>
        <g data-s="4"><rect x="283" y="160" width="74" height="5" fill="#000"/><rect x="283" y="168" width="52" height="5" fill="#000"/></g>
        <g data-s="5"><rect x="283" y="176" width="26" height="6" rx="3" fill="#000"/></g>
        <g data-s="6"><rect x="277" y="190" width="41" height="27" rx="2" ${paper} stroke-width="1.6"/><rect x="323" y="190" width="41" height="27" rx="2" ${paper} stroke-width="1.6"/><rect x="369" y="190" width="40" height="27" rx="2" ${paper} stroke-width="1.6"/><path d="M282 209 h24 M328 209 h22 M374 209 h26" ${thin}/></g>
        <g data-s="7" class="fg-stamp"><circle cx="343" cy="176" r="24" fill="#fff" stroke="#000" stroke-width="2.6"/><path d="M331 177 l8 8 l16 -18" fill="none" stroke="#000" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>
      </g>
    </g>

    <!-- Seppä -->
    <g class="fg-smith">
      <path d="M548 382 L552 318 M582 382 L578 318" ${ink} stroke-width="3"/>
      <path d="M536 384 q12 -8 22 0 z M572 384 q12 -8 22 0 z" fill="#000" stroke="#000" stroke-width="2"/>
      <path d="M532 236 Q526 300 536 322 L594 322 Q604 300 598 236 Q582 222 566 222 Q548 222 532 236 Z" ${paper}/>
      <path d="M540 252 L590 252 L594 326 L536 326 Z" fill="#333" stroke="#000" stroke-width="2.4"/>
      <path d="M546 264 l40 0 M548 300 l36 0" stroke="#fff" stroke-width="1.4" opacity=".5"/>
      <path d="M598 246 Q618 274 602 300" ${ink} stroke-width="3"/>
      <circle cx="600" cy="302" r="6" ${paper}/>
      <!-- Vasaraa pitelevä käsi kääntyy olkapään ympäri (piirretään ennen päätä, jotta pää jää eteen) -->
      <g class="fg-arm" transform="translate(538 238)">
        <path d="M0 0 Q-30 4 -58 0" ${ink} stroke-width="3"/>
        <circle cx="-60" cy="0" r="6.5" ${paper}/>
        <!-- Vasara: puuvarsi ja teräksinen pää, jonka iskupinta on alaspäin ja kapea taka-osa ylöspäin -->
        <path d="M-56 0 L-112 0" stroke="#000" stroke-width="8" stroke-linecap="round"/>
        <path d="M-56 0 L-112 0" stroke="#c9a46b" stroke-width="4.4" stroke-linecap="round"/>
        <path d="M-70 -1 l8 0 M-84 1 l10 0" stroke="#8a6a3c" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M-120 0 L-96 0 L-98 -5 L-98 -17 L-103 -29 L-113 -29 L-118 -17 L-118 -5 Z" fill="#6b6b70" stroke="#000" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M-118 -5 L-98 -5 M-116 -17 L-100 -17" stroke="#000" stroke-width="1.4"/>
        <path d="M-114 -12 L-114 -24" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
      </g>
      <!-- Pää: iso nenä, parta ja huivi -->
      <circle cx="566" cy="190" r="27" ${paper}/>
      <path d="M540 188 Q542 160 566 160 Q594 160 594 188 L590 178 Q566 168 546 178 Z" fill="#fedf6a" stroke="#000" stroke-width="2.2"/>
      <path d="M594 176 l12 -6 l-4 12" ${paper} stroke-width="2"/>
      <path d="M542 200 Q546 232 566 234 Q588 232 590 200 Q576 212 566 210 Q554 212 542 200 Z" fill="#000"/>
      <circle cx="553" cy="190" r="2.6" fill="#000"/>
      <path class="fg-brow" d="M547 182 l11 3" ${ink} stroke-width="2.4"/>
      <circle cx="543" cy="198" r="7.5" ${paper}/>
      <path class="fg-sweat" d="M584 170 q-4 8 0 10 q4 -2 0 -10 z" fill="#fff" stroke="#000" stroke-width="1.6" opacity="0"/>
    </g>
  </g>
  <g class="fg-sparks"></g>
  <g class="fg-note">
    <text x="196" y="42" font-family="Reenie Beanie, cursive" font-size="34" transform="rotate(-4 196 42)">${EN ? 'hand-forged, no templates' : 'käsin taottu, ei valmispohjaa'}</text>
    <path d="M${EN ? 470 : 500} 30 Q548 40 520 84 Q498 110 438 118" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M452 106 L436 118 L454 126" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>
<p class="fg-step" aria-hidden="true"></p>`;

  const box = document.createElement('div');
  box.id = 'forge';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = svg;
  const start = () => {
    const scene = document.getElementById('scene');
    if (scene) scene.after(box); else document.body.prepend(box);
    init();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  function init() {
    const $ = (s) => box.querySelector(s);
    const arm = $('.fg-arm'), sparksG = $('.fg-sparks'), monitor = $('.fg-monitor'), hot = $('.fg-hot');
    const flame = $('.fg-flame'), sweat = $('.fg-sweat'), cur = $('.fg-cur'), stepEl = $('.fg-step');
    const turb = box.querySelector('feTurbulence');
    const pieces = [...box.querySelectorAll('[data-s]')].sort((a, b) => a.dataset.s - b.dataset.s);
    const steps = EN
      ? ['1. talking it through…', '2. making a plan…', '3. building…', '4. done!']
      : ['1. keskustellaan…', '2. suunnitellaan…', '3. rakennetaan…', '4. valmis!'];
    let shown = 0;
    const show = (n) => {
      pieces.forEach((p, i) => p.classList.toggle('on', i < n));
      cur.style.display = n === 0 ? '' : 'none';
      const s = n >= 7 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0;
      stepEl.textContent = steps[s];
      box.classList.toggle('done', n >= 7);
    };
    show(0);

    // Missä kohtaa sivua seppä näkyy ja kummalla puolella (teksti on toisella puolella)
    const places = { alku: 'right', palvelut: 'left', soittovuoro: 'left', tyotapa: 'right low', yhteys: 'left' };
    const sections = [...document.querySelectorAll('main section[id], body > section[id], section[id]')];
    const logos = document.querySelector('.logos');
    let place = '', curId = '';
    // Montako osaa näytöllä on valmiina missäkin kohdassa sivua: joka kerta, kun seppä tulee taas
    // näkyviin, työ on edennyt, ja vasta Yhteystiedoissa sivu on valmis.
    const stageAt = { alku: 1, palvelut: 3, kalentio: 4, soittovuoro: 4, tarina: 4, tyot: 5, tyotapa: 6, hinnat: 6, yhteys: 7 };
    function where() {
      const mid = innerHeight / 2;
      let best = null, bestD = Infinity;
      for (const s of sections) {
        const r = s.getBoundingClientRect();
        const d = r.top > mid ? r.top - mid : r.bottom < mid ? mid - r.bottom : 0;
        if (d < bestD) { bestD = d; best = s; }
      }
      curId = best ? best.id : '';
      let p = mobile() ? (best && best.id === 'alku' ? 'mobile' : '') : (best && places[best.id]) || '';
      // Puhelimella seppä näkyy myös Yhteystietojen yläpuolella valmiin sivun kanssa (paikallaan sivulla, ei kiinteänä)
      const yh = document.getElementById('yhteys');
      if (mobile() && yh) {
        const r = yh.getBoundingClientRect();
        if (r.top < innerHeight * 1.3 && r.bottom > 0) { p = 'mobile mend'; box.style.top = (r.top + scrollY - 50) + 'px'; }
        else box.style.top = '';
      }
      // Logorivi: seppä väistää, kun rivi kulkee sen kohdalta
      if (logos && p && !mobile()) {
        const r = logos.getBoundingClientRect();
        if (r.bottom > innerHeight * 0.18 && r.top < innerHeight * 0.82) p = '';
      }
      if (p !== place) {
        place = p;
        if (p.includes('mend')) { shown = 7; show(7); }
        box.className = (p ? 'on ' + p : '') + (best && best.id === 'alku' ? ' hero' : '') + (box.classList.contains('done') ? ' done' : '');
      }
    }

    // Kuinka valmis sivu on: vierityksen mukaan 0…7 osaa
    let loopStart = performance.now();
    const target = () => {
      if (place.includes('mend')) return 7;
      if (mobile()) {
        // Puhelimella seppä näkyy vain alussa: sivu rakentuu ajan kanssa (n. 1,6 s per osa), on hetken valmiina ja alkaa alusta
        if (reduce) return 4;
        const t = (performance.now() - loopStart) / 1000;
        if (t > 17) { loopStart = performance.now(); return 0; }
        return Math.min(7, Math.floor(t / 1.6));
      }
      return stageAt[curId] ?? 0;
    };

    // Teho: "Pidä pohjassa" -painike ja ww:boost-tapahtuma (hintakortit, lomake) nopeuttavat sepän tahtia
    let holding = false, boost = 0;
    const pw = document.getElementById('power');
    if (pw) {
      pw.addEventListener('pointerdown', () => { holding = true; });
      for (const ev of ['pointerup', 'pointercancel', 'blur']) pw.addEventListener(ev, () => { holding = false; });
      pw.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') holding = true; });
      pw.addEventListener('keyup', () => { holding = false; });
    }
    addEventListener('ww:boost', (e) => { boost = Math.max(boost, typeof e.detail === 'number' ? e.detail : 0.4); });
    let power = 0;

    function spark(x, y) {
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, len = 5 + Math.random() * 7, d = 26 + Math.random() * 34;
        const l = document.createElementNS(NS, 'line');
        l.setAttribute('x1', x); l.setAttribute('y1', y);
        l.setAttribute('x2', x + Math.cos(a) * len); l.setAttribute('y2', y + Math.sin(a) * len);
        l.setAttribute('stroke', i % 3 ? '#e0b400' : '#000');
        l.setAttribute('stroke-width', '2.6'); l.setAttribute('stroke-linecap', 'round');
        sparksG.appendChild(l);
        l.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 10}px)`, opacity: 0 }],
          { duration: 380 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => l.remove();
      }
    }
    function hit() {
      const t = target();
      if (shown < t) {
        shown++;
        show(shown);
        const p = pieces[shown - 1];
        p.animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: 0.6 }, { transform: 'scale(1)', opacity: 1 }],
          { duration: 320, easing: 'ease-out' });
      }
      spark(430, 238);
      monitor.animate([{ transform: 'translate(0,-3px)' }, { transform: 'translate(0,0)' }], { duration: 160 });
      hot.animate([{ transform: 'scaleY(.7)' }, { transform: 'scaleY(1)' }], { duration: 180 });
    }

    // Vasaran liike: hidas nosto, nopea isku. Kulma asteina, 0 = vasara palalla.
    let phase = 0, last = performance.now(), boilT = 0, seed = 1, wasDown = false;
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      where();
      power += ((holding ? 1 : 0) - power) * Math.min(1, dt * (holding ? 2 : 1.2));
      if (boost > 0) { power = Math.max(power, boost); boost = Math.max(0, boost - dt * 0.6); }
      const t = target();
      if (shown > t) { shown = t; show(shown); }  // ylös vieritettäessä osat lähtevät heti
      const done = shown >= 7 && t >= 7;
      let angle;
      if (done) {
        angle = 70 + Math.sin(now / 600) * 3;       // valmis: vasara levossa olalla
        wasDown = false;
      } else {
        phase = (phase + dt * (0.95 + power * 2.6)) % 1;
        if (phase < 0.72) { const k = phase / 0.72; angle = 105 * (1 - Math.pow(1 - k, 3)); }
        else if (phase < 0.84) { const k = (phase - 0.72) / 0.12; angle = 105 * (1 - k * k); }
        else angle = 0;
        const down = phase >= 0.84;
        if (down && !wasDown && place) hit();
        wasDown = down;
      }
      arm.setAttribute('transform', `translate(538 238) rotate(${angle.toFixed(1)})`);
      // Liekki lepattaa ja hiki näkyy, kun seppä takoo täysillä
      flame.setAttribute('transform', `translate(119 380) scale(1 ${(1 + Math.sin(now / 90) * 0.06 + Math.sin(now / 37) * 0.04).toFixed(3)}) translate(-119 -380)`);
      sweat.setAttribute('opacity', power > 0.5 ? '1' : '0');
      // Viivat "elävät" kuin piirroselokuvassa: suodattimen kohinaa vaihdetaan muutaman kerran sekunnissa
      boilT += dt;
      if (boilT > 0.14) { boilT = 0; seed = (seed % 3) + 1; turb.setAttribute('seed', seed); }
      requestAnimationFrame(frame);
    }

    if (reduce) {
      // Vähennetty liike: ei animaatiota, sivu on valmiina vierityksen mukaan
      const still = () => { where(); shown = target(); show(shown); arm.setAttribute('transform', 'translate(538 238) rotate(0)'); };
      addEventListener('scroll', still, { passive: true });
      addEventListener('resize', still);
      still();
    } else requestAnimationFrame(frame);
  }
})();
