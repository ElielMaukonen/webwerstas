// Web Werstas Oy – taustan 3D-kone.
const EN = document.documentElement.lang === 'en'; // englanninkielinen versio (/en/)
// Kaikki osat piirretään koodilla (three.js). Ei videoita, ei 3D-malleja.
// Rakenne: 1) tekstin paljastus, 2) studio-valaistus, 3) osat, 4) kamerakäsikirjoitus, 5) silmukka.

// three.js ladataan vasta sivun latauduttua (ks. boot), jotta teksti ja valikko toimivat heti.
let THREE;

document.documentElement.classList.add('js');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 0. Ylävalikko näyttää, missä osiossa ollaan ---------- */
{
  const links = new Map([...document.querySelectorAll('.top nav a')].map((a) => [a.getAttribute('href').slice(1), a]));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) {
      for (const a of links.values()) a.removeAttribute('aria-current');
      links.get(e.target.id)?.setAttribute('aria-current', 'true');
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach((s) => io.observe(s));
}

/* Leiki koneella -painike avaa kiihdytyksen ja piirustustilan */
{
  const play = document.getElementById('play'), tools = document.getElementById('dock-tools');
  play?.addEventListener('click', () => {
    const open = tools.hidden;
    tools.hidden = !open;
    play.setAttribute('aria-expanded', String(open));
    play.textContent = open ? (EN ? 'Close' : 'Sulje') : (EN ? 'Try the forge' : 'Kokeile sepän pajaa');
  });
  // Sähköpostiosoitteen kopiointi, jos koneella ei ole sähköpostiohjelmaa
  for (const b of document.querySelectorAll('.copy')) b.addEventListener('click', async () => {
    const out = b.nextElementSibling;
    try { await navigator.clipboard.writeText(b.dataset.copy); out.textContent = EN ? 'Copied' : 'Kopioitu'; }
    catch { out.textContent = (EN ? 'Copy the address manually' : 'Kopioi osoite käsin'); }
    setTimeout(() => { out.textContent = ''; }, 2500);
  });
}

/* ---------- 1. Tekstin paljastus vierityksen mukaan ---------- */
// Otsikko pilkotaan sanoiksi, jotka nousevat porrastetusti. Ruudunlukija lukee alkuperäisen tekstin.
// Puhelimella pääotsikko näytetään heti valmiina: animointi siirtäisi sivun suurimman tekstin piirtoa (LCP) sekunteja.
if (matchMedia('(max-width: 800px)').matches) document.querySelectorAll('h1.split').forEach((h) => h.classList.remove('split'));
for (const h of document.querySelectorAll('.split')) {
  h.setAttribute('aria-label', h.textContent.replace(/\u00ad/g, '').trim().replace(/\s+/g, ' '));
  let n = 0;
  const wrap = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
          const inner = document.createElement('span'); inner.textContent = part;
          inner.style.transitionDelay = (n++ * 0.07) + 's';
          w.appendChild(inner); frag.appendChild(w);
        });
        child.replaceWith(frag);
      } else wrap(child);
    }
  };
  wrap(h);
  h.classList.add('reveal');
}
const reveals = [...document.querySelectorAll('.reveal')];
function updateReveals() {
  const limit = innerHeight * 0.9;
  for (const el of reveals) {
    if (!el.classList.contains('in') && el.getBoundingClientRect().top < limit) el.classList.add('in');
  }
}
// Vierityspalkki
const bar = document.querySelector('.progress span');
function updateProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
}
addEventListener('scroll', updateProgress, { passive: true });
updateProgress();

addEventListener('scroll', updateReveals, { passive: true });
addEventListener('resize', updateReveals);
updateReveals();

/* ---------- WebGL tai varasuunnitelma ---------- */
const canvas = document.getElementById('scene');
let renderer = null;
// 3D käynnistetään vasta, kun sivun teksti on näkyvissä: sisältö tulee esiin nopeammin varsinkin puhelimella.
async function boot() {
  try { THREE = await import('./vendor/three.custom.min.js'); }
  catch (e) { document.documentElement.classList.add('no-webgl'); return; }
  const phone = matchMedia('(max-width: 800px)').matches;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) {
    document.documentElement.classList.add('no-webgl');
  }
  if (renderer) { start(renderer); canvas.classList.add('ready'); }
}
const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
// Puhelimella 3D odottaa hetken, jotta avausanimaatio ja otsikko ehtivät piirtyä ennen raskasta käynnistystä.
const bootDelay = matchMedia('(max-width: 800px)').matches ? 1800 : 0;
const later = () => setTimeout(() => idle(boot, { timeout: 1500 }), bootDelay);
if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });

function start(renderer) {
  const isPhone = matchMedia('(max-width: 800px)').matches;
  const maxRatio = Math.min(devicePixelRatio || 1, isPhone ? 2 : 2);
  let pixelRatio = maxRatio;
  let drewLast = true, sinceStart = 0, slow = 0;
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0xffffff, 1); // sivun valkoinen tausta
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.55;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 1000);

  /* ---------- 2. Studio: pimeä huone, softbox ja kaksi valolistaa ---------- */
  // Metalli näyttää vain sen, mitä se heijastaa. Rakennetaan pieni studio ja leivotaan se ympäristöksi.
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x020202);
  const panel = (w, h, power, pos, color = 0xffffff) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    studio.add(m);
  };
  panel(22, 14, 3.2, [-22, 20, 20]);            // pääsoftbox, vinosti ylhäältä
  panel(2.4, 34, 7, [30, 4, 12]);               // valolista: reunaviiva
  panel(2.4, 34, 4, [-30, 4, -14]);             // valolista toiselta puolelta
  panel(16, 10, 3.4, [8, 22, -24], 0xffffff);   // neutraali takavalo (keltainen värjäsi alumiinin)
  panel(40, 6, 0.35, [0, -20, 0]);              // heikko täyte alhaalta
  panel(30, 12, 1.4, [6, 30, 26]);              // pehmeä etuvalo ylhäältä
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, 0.03).texture;
  scene.environmentIntensity = 2.1;

  /* ---------- 3. Materiaalit: tasainen pinta + kiillotettu reuna ---------- */
  const mat = (color, metalness, roughness, extra = {}) =>
    new THREE.MeshPhysicalMaterial({ color, metalness, roughness, ...extra });
  const steel  = [mat(0x9aa0a6, 1, 0.42), mat(0xd2d6da, 1, 0.1)];
  const copper = [mat(0xfedf6a, 1, 0.3), mat(0xfff0b0, 1, 0.08)]; // keltainen #fedf6a metallina
  const dark   = [mat(0xe9e9e9, 0.15, 0.35, { clearcoat: 0.7, clearcoatRoughness: 0.25 }), mat(0xbdbdc2, 1, 0.15)]; // vaalea pohjalevy: musta teksti erottuu koneen päällä
  const lineMat = new THREE.LineBasicMaterial({ color: 0x000000 });

  const machine = new THREE.Group();
  scene.add(machine);
  const parts = [];      // { obj, base, lift, order } purkunäkymää varten
  const labelTargets = []; // { obj, text } osien nimet purkunäkymässä
  const meshes = [];     // piirustustilaa varten

  // Piirustuksen apuviivat (keskiviivat, jakoympyrät, mittaviivat): näkyvät vain piirustustilassa
  const drawingExtras = [];
  const dashMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.5 });
  const thinMat = new THREE.LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.6 });
  // Viiva pisteiden kautta. Katkoviiva tehdään itse pätkinä (pitkä–lyhyt kuten keskiviiva), koska
  // kevennetyssä three.js-paketissa ei ole katkoviivamateriaalia.
  function drawLine(parent, pts, dashed = false, loop = false) {
    if (loop) pts = [...pts, pts[0]];
    const seg = [];
    if (dashed) {
      const pattern = [2.2, 0.6, 0.4, 0.6]; // viiva, väli, piste, väli
      let k = 0, left = pattern[0];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], len = a.distanceTo(b);
        let t = 0;
        while (t < len) {
          const step = Math.min(left, len - t);
          if (k % 2 === 0) seg.push(a.clone().lerp(b, t / len), a.clone().lerp(b, (t + step) / len));
          t += step; left -= step;
          if (left <= 1e-6) { k = (k + 1) % pattern.length; left = pattern[k]; }
        }
      }
    } else for (let i = 0; i < pts.length - 1; i++) seg.push(pts[i], pts[i + 1]);
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(seg), dashed ? dashMat : thinMat);
    parent.add(l);
    drawingExtras.push(l);
    return l;
  }
  const circlePts = (rad, y, n = 96) => Array.from({ length: n }, (_, i) => new THREE.Vector3(Math.cos((i / n) * Math.PI * 2) * rad, y, Math.sin((i / n) * Math.PI * 2) * rad));
  function addMesh(parent, geometry, materials) {
    const mesh = new THREE.Mesh(geometry, materials);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 30), lineMat);
    edges.visible = false;
    mesh.add(edges);
    parent.add(mesh);
    meshes.push({ mesh, edges });
    return mesh;
  }
  function addPart(obj, lift, order) {
    machine.add(obj);
    parts.push({ obj, base: obj.position.clone(), lift: new THREE.Vector3(...lift), order });
  }

  // Ratas: hampaat ääriviivana, akselin reikä ja keventävät reiät, pursotus viistetyllä reunalla.
  function gearGeometry(teeth, module, thickness, lighten) {
    const r = (module * teeth) / 2, ra = r + module, rf = r - 1.25 * module, p = (Math.PI * 2) / teeth;
    const s = new THREE.Shape();
    for (let i = 0; i < teeth; i++) {
      const t = i * p;
      [[rf, t - 0.5 * p], [rf, t - 0.27 * p], [ra, t - 0.12 * p], [ra, t + 0.12 * p], [rf, t + 0.27 * p]]
        .forEach(([rr, a], j) => {
          const x = rr * Math.cos(a), y = rr * Math.sin(a);
          if (i === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y);
        });
    }
    s.closePath();
    const hole = (x, y, rad) => { const h = new THREE.Path(); h.absarc(x, y, rad, 0, Math.PI * 2, true); s.holes.push(h); };
    hole(0, 0, 1.7);
    if (lighten) for (let k = 0; k < lighten; k++) {
      const a = (k / lighten) * Math.PI * 2;
      hole(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.17);
    }
    const g = new THREE.ExtrudeGeometry(s, {
      depth: thickness, curveSegments: 28,
      bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.16, bevelSegments: 3,
    });
    g.rotateX(-Math.PI / 2); // makaamaan: pursotus ylöspäin
    return { geometry: g, radius: r };
  }

  // Rataskoneisto: kolme toisiinsa tarttuvaa ratasta.
  const M = 1;
  const gearDefs = [
    { teeth: 30, lighten: 6, mats: steel,  y: 0.6 },
    { teeth: 18, lighten: 5, mats: copper, y: 0.6 },
    { teeth: 12, lighten: 0, mats: steel,  y: 0.6 },
  ];
  const theta1 = -0.55, theta2 = 0.95; // ratasparien välinen suunta
  const rA = (M * 30) / 2, rB = (M * 18) / 2, rC = (M * 12) / 2;
  const centers = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(Math.cos(theta1) * (rA + rB), Math.sin(theta1) * (rA + rB)),
  ];
  centers.push(centers[1].clone().add(new THREE.Vector2(Math.cos(theta2) * (rB + rC), Math.sin(theta2) * (rB + rC))));
  const mid = new THREE.Vector2();
  centers.forEach((c) => mid.add(c));
  mid.divideScalar(3);
  centers.forEach((c) => c.sub(mid));

  const gears = gearDefs.map((d, i) => {
    const { geometry } = gearGeometry(d.teeth, M, 3, d.lighten);
    const pivot = new THREE.Group();
    pivot.position.set(centers[i].x, d.y, -centers[i].y);
    const mesh = addMesh(pivot, geometry, d.mats);
    const pr = (M * d.teeth) / 2, ext = pr + 3;
    drawLine(pivot, circlePts(pr, 3.45), true, true);
    drawLine(pivot, [new THREE.Vector3(-ext, 3.45, 0), new THREE.Vector3(ext, 3.45, 0)], true);
    drawLine(pivot, [new THREE.Vector3(0, 3.45, -ext), new THREE.Vector3(0, 3.45, ext)], true);
    addPart(pivot, [centers[i].x * 0.25, 9 + i * 5, -centers[i].y * 0.25], 0.55 + i * 0.12);
    // Purkunäkymän osat nimetään työvaiheiden mukaan (Työtapa-osio)
    if (i < 2) labelTargets.push({ obj: pivot, text: i === 0 ? (EN ? '2. Plan' : '2. Suunnitelma') : (EN ? '3. Build' : '3. Rakennus') });
    return { mesh, teeth: d.teeth, pivot };
  });

  // Kipinät: ratasparin kohtaamiskohdasta lentää kuparisia kipinöitä (vain tehokkaalla laitteella)
  const SPARKS = 60;
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(SPARKS * 3);
  const sparkVel = new Float32Array(SPARKS * 3);
  const sparkLife = new Float32Array(SPARKS);
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ color: 0xe0b400, size: 0.35, transparent: true, opacity: 0.9, depthWrite: false });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  sparks.frustumCulled = false;
  const contact = new THREE.Vector3(Math.cos(theta1) * rA, 3.1, -Math.sin(theta1) * rA);
  gears[0].pivot.add(sparks);
  let sparkAcc = 0;
  function updateSparks(dt, rate) {
    sparkAcc += dt * rate;
    for (let i = 0; i < SPARKS; i++) {
      if (sparkLife[i] <= 0 && sparkAcc >= 1) {
        sparkAcc -= 1; sparkLife[i] = 0.5 + Math.random() * 0.5;
        sparkPos.set([contact.x, contact.y, contact.z], i * 3);
        sparkVel.set([(Math.random() - 0.5) * 6, 2 + Math.random() * 5, (Math.random() - 0.5) * 6], i * 3);
      }
      if (sparkLife[i] > 0) {
        sparkLife[i] -= dt;
        sparkVel[i * 3 + 1] -= 14 * dt;
        for (let k = 0; k < 3; k++) sparkPos[i * 3 + k] += sparkVel[i * 3 + k] * dt;
        if (sparkLife[i] <= 0) sparkPos.set([0, -999, 0], i * 3);
      }
    }
    sparkGeo.attributes.position.needsUpdate = true;
  }
  for (let i = 0; i < SPARKS; i++) sparkPos.set([0, -999, 0], i * 3);

  // Pohjalevy: pyöristetty suorakulmio
  {
    const box = new THREE.Box2();
    centers.forEach((c, i) => box.expandByPoint(c.clone().addScalar((gearDefs[i].teeth / 2 + 3))).expandByPoint(c.clone().addScalar(-(gearDefs[i].teeth / 2 + 3))));
    const w = box.max.x - box.min.x, h = box.max.y - box.min.y, rad = 4;
    const s = new THREE.Shape();
    const x0 = box.min.x, y0 = box.min.y;
    s.moveTo(x0 + rad, y0);
    s.lineTo(x0 + w - rad, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + rad);
    s.lineTo(x0 + w, y0 + h - rad); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - rad, y0 + h);
    s.lineTo(x0 + rad, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - rad);
    s.lineTo(x0, y0 + rad); s.quadraticCurveTo(x0, y0, x0 + rad, y0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 3, curveSegments: 12 });
    g.rotateX(-Math.PI / 2);
    const plate = new THREE.Group();
    plate.position.y = -1.8;
    addMesh(plate, g, dark);
    addPart(plate, [0, -10, 0], 0.1);
    labelTargets.push({ obj: plate, text: EN ? '1. Conversation' : '1. Keskustelu' });
    {
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      const yy = 1.8, off = 3.2, a = 1.1;            // levyn yläpinnan korkeus ryhmässä, etäisyys reunasta, nuolen koko
      const zF = -y0 + off, xR = x0 + w + off;       // etureuna (z = −y) ja oikea reuna
      // Leveys: apuviivat reunoista ja mittaviiva nuolineen
      drawLine(plate, [V(x0, yy, -y0 + 0.6), V(x0, yy, zF + 1)]);
      drawLine(plate, [V(x0 + w, yy, -y0 + 0.6), V(x0 + w, yy, zF + 1)]);
      drawLine(plate, [V(x0, yy, zF), V(x0 + w, yy, zF)]);
      drawLine(plate, [V(x0 + a, yy, zF - a * 0.4), V(x0, yy, zF), V(x0 + a, yy, zF + a * 0.4)]);
      drawLine(plate, [V(x0 + w - a, yy, zF - a * 0.4), V(x0 + w, yy, zF), V(x0 + w - a, yy, zF + a * 0.4)]);
      // Syvyys
      drawLine(plate, [V(x0 + w + 0.6, yy, -y0), V(xR + 1, yy, -y0)]);
      drawLine(plate, [V(x0 + w + 0.6, yy, -(y0 + h)), V(xR + 1, yy, -(y0 + h))]);
      drawLine(plate, [V(xR, yy, -y0), V(xR, yy, -(y0 + h))]);
      drawLine(plate, [V(xR - a * 0.4, yy, -y0 - a), V(xR, yy, -y0), V(xR + a * 0.4, yy, -y0 - a)]);
      drawLine(plate, [V(xR - a * 0.4, yy, -(y0 + h) + a), V(xR, yy, -(y0 + h)), V(xR + a * 0.4, yy, -(y0 + h) + a)]);
    }

    // Kulmapultit
    const boltGeo = new THREE.CylinderGeometry(1.3, 1.3, 1, 6);
    [[x0 + 2.6, y0 + 2.6], [x0 + w - 2.6, y0 + 2.6], [x0 + 2.6, y0 + h - 2.6], [x0 + w - 2.6, y0 + h - 2.6]].forEach(([bx, by], k) => {
      const b = new THREE.Group();
      b.position.set(bx, 0.3, -by);
      addMesh(b, boltGeo, steel);
      addPart(b, [bx * 0.15, 22 + k, -by * 0.15], 0.95);
    });
  }

  // Akselit ja mutterit
  const axleGeo = new THREE.CylinderGeometry(1.6, 1.6, 7, 32);
  const nutGeo = new THREE.CylinderGeometry(2.5, 2.5, 1.6, 6);
  centers.forEach((c, i) => {
    const axle = new THREE.Group();
    axle.position.set(c.x, 2, -c.y);
    addMesh(axle, axleGeo, steel);
    addPart(axle, [0, 16 + i * 2, 0], 0.75);
    const nut = new THREE.Group();
    nut.position.set(c.x, 4.6, -c.y);
    addMesh(nut, nutGeo, i === 1 ? steel : copper);
    addPart(nut, [0, 26 + i * 2, 0], 1.0);
    if (i === 2) labelTargets.push({ obj: nut, text: EN ? '4. Launch and care' : '4. Julkaisu ja ylläpito' });
  });

  const machineMeshes = meshes.slice(); // läppäri ei kuulu piirustukseen

  /* ---------- 3b. Kannettava tietokone (Kalentio-kohta) ---------- */
  // Mitat noin 32 × 22 yksikköä. Kansi aukeaa saranan ympäri vierityksen mukaan.
  function roundedRect(w, h, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  const slab = (w, h, r, depth, bevel = 0.18) => {
    const g = new THREE.ExtrudeGeometry(roundedRect(w, h, r), {
      depth, curveSegments: 10, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3,
    });
    g.rotateX(-Math.PI / 2);
    return g;
  };
  // Mittasuhteet kuten 14 tuuman MacBook Prossa (31,3 × 22,1 cm, runko noin 1 cm, kansi 0,5 cm)
  const LW = 32, LD = 22;
  const alu = [mat(0xcdd0d4, 0.75, 0.34), mat(0xf0f2f4, 1, 0.1)];   // hiekkapuhallettu pinta + kiillotettu reuna
  const keyMat = mat(0x2a2a2e, 0.2, 0.38);
  const blk = mat(0x060607, 0.3, 0.7);
  const laptop = new THREE.Group();
  laptop.visible = false;
  scene.add(laptop);
  const m4 = new THREE.Matrix4();

  // Runko
  const base = new THREE.Mesh(slab(LW, LD, 1.4, 0.52, 0.12), alu);
  laptop.add(base);
  const TOP = 0.64; // rungon yläpinnan korkeus
  // Peukalokolo etureunassa kannen avaamista varten
  const scoop = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 0.5), mat(0xa9acb1, 0.7, 0.45));
  scoop.position.set(0, TOP - 0.05, LD / 2 - 0.05);
  laptop.add(scoop);
  // Kumijalat
  const footGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.16, 24);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const f = new THREE.Mesh(footGeo, blk);
    f.position.set(x * (LW / 2 - 2.6), -0.2, z * (LD / 2 - 2.6));
    laptop.add(f);
  }
  // Liitännät kyljissä: vasemmalla MagSafe, 2 × Thunderbolt ja kuulokeliitäntä, oikealla SDXC, Thunderbolt ja HDMI
  const port = (side, z, w, h = 0.26) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, h * 0.7, w * 0.85), mat(0x0a0a0b, 0.2, 0.8));
    p.position.set(side * (LW / 2 + 0.1), 0.26, z);
    laptop.add(p);
  };
  port(-1, -6.6, 1.7); port(-1, -3.6, 0.95); port(-1, -2.0, 0.95);
  const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 16), blk);
  jack.rotation.z = Math.PI / 2; jack.position.set(-(LW / 2 + 0.09), 0.27, 1.4); laptop.add(jack);
  port(1, -5.4, 2.4, 0.22); port(1, -1.6, 0.95); port(1, 0.8, 1.55, 0.4);

  // Näppäimistön syvennys
  // Syvennys rajataan tarkasti näppäimistön ympärille (näppäimet z −9,25 … 0,63)
  const well = new THREE.Mesh(slab(27.4, 10.6, 0.5, 0.02, 0.02), mat(0x040405, 0.1, 0.9));
  well.position.set(0, TOP - 0.03, -4.31);
  laptop.add(well);
  // Näppäimistö oikeassa asettelussa: funktiorivi Touch ID:llä, viisi riviä, käänteinen T-nuolinäppäimistö
  const U = 1.78, GAP = 0.24, KH = 0.17;
  const keyGeos = new Map();
  const keyGeo = (w, h) => {
    const k = w.toFixed(2) + 'x' + h.toFixed(2);
    if (!keyGeos.has(k)) keyGeos.set(k, slab(w, h, Math.min(0.22, h / 3), KH, 0.04));
    return keyGeos.get(k);
  };
  const keyboard = new THREE.Group();
  keyboard.position.set(0, TOP - 0.02, -LD / 2 + 1.75);
  laptop.add(keyboard);
  const fk = (15 - 1.5 - 1) / 12;
  const rowsDef = [
    { h: 0.55, keys: [1.5, ...Array(12).fill(fk), 1] },
    { h: 1, keys: [...Array(13).fill(1), 2] },
    { h: 1, keys: [1.5, ...Array(12).fill(1), 1.5] },
    { h: 1, keys: [1.75, ...Array(11).fill(1), 2.25] },
    { h: 1, keys: [2.25, ...Array(10).fill(1), 2.75] },
    { h: 1, keys: [1, 1, 1, 1.25, 5.5, 1.25, 1, 'arrows'] },
  ];
  let zRow = 0, space = null, touchId = null;
  const addKey = (x, z, w, h, m = keyMat) => {
    const k = new THREE.Mesh(keyGeo(w * U - GAP, h * U - GAP), m);
    k.position.set(x + (w * U) / 2, 0, z + (h * U) / 2);
    keyboard.add(k);
    return k;
  };
  rowsDef.forEach((row, ri) => {
    let x = -7.5 * U;
    row.keys.forEach((w, ki) => {
      if (w === 'arrows') {
        addKey(x, zRow, 1, 1);                                  // vasen
        addKey(x + U, zRow, 1, 0.5); addKey(x + U, zRow + U / 2, 1, 0.5); // ylös / alas
        addKey(x + 2 * U, zRow, 1, 1);                          // oikea
        return;
      }
      const isTouch = ri === 0 && ki === row.keys.length - 1;
      const k = addKey(x, zRow, w, row.h, isTouch ? mat(0x141416, 0.5, 0.25) : keyMat);
      if (isTouch) {
        touchId = k;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 32), mat(0x5a5c60, 1, 0.3));
        ring.rotation.x = Math.PI / 2; ring.position.y = KH + 0.06; k.add(ring);
      }
      if (ri === 5 && w === 5.5) space = k;
      x += w * U;
    });
    zRow += row.h * U;
  });
  // Kaiutinritilät näppäimistön molemmin puolin
  const dotGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.04, 6);
  const dots = new THREE.InstancedMesh(dotGeo, dark, 2 * 6 * 38);
  let n = 0;
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 38; j++) {
    m4.makeTranslation(side * (14.85 + (i - 2.5) * 0.24), TOP - 0.01, -LD / 2 + 1.75 + j * 0.27 + (i % 2) * 0.135);
    dots.setMatrixAt(n++, m4);
  }
  dots.count = n;
  laptop.add(dots);
  // Force Touch -kosketuslevy: lasipinta, joka on lähes rungon värinen
  // Kosketuslevy näppäimistön ja etureunan väliin: rungon sävyinen lasi ja sen ympärillä ohut sauma
  const PADW = 15.2, PADD = 8.0, PADZ = 6.0;
  const seam = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(PADW + 0.12, PADD + 0.12, 0.62), 10), mat(0x3a3b3e, 0.6, 0.5));
  seam.rotation.x = -Math.PI / 2;
  seam.position.set(0, TOP + 0.002, PADZ);
  const pad = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(PADW, PADD, 0.56), 10), mat(0xbfc2c7, 0.45, 0.3));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, TOP + 0.004, PADZ);
  laptop.add(seam, pad);
  // Musta saranapalkki takareunassa
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, LW - 6.5, 24), mat(0x121214, 0.5, 0.35));
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(0, 0.7, -LD / 2 + 0.5);
  laptop.add(barrel);

  // Kansi ja näyttö. Saranan kohta on rungon takareuna.
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.8, -LD / 2 + 0.5);
  laptop.add(hinge);
  const lid = new THREE.Mesh(slab(LW, LD - 1, 1.4, 0.2, 0.08), alu);
  lid.position.z = (LD - 1) / 2;   // kansi kääntyy saranasta
  hinge.add(lid);

  // Kalention logo kannessa: kiillotettu peilipinta harjatussa metallissa ja hento upotuksen varjo.
  // Merkki kuten Kalention sovelluskuvake: pyöreäkulmainen kehys, nouseva aurinko säteineen ja horisontti.
  function engraving(shadow) {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = g.strokeStyle = '#fff';
    if (shadow) g.filter = 'blur(6px)';
    const cx = 512, top = 120, S = 460;            // merkin koko pikseleinä
    const u = S / 64;                              // kuvakkeen 64 yksikön ruudukko
    const x0 = cx - S / 2;
    g.lineWidth = 2.2 * u;
    g.beginPath(); g.roundRect(x0 + 1.1 * u, top + 1.1 * u, S - 2.2 * u, S - 2.2 * u, 13 * u); g.stroke();
    // Aurinko: puoliympyrä (14,38)–(50,38), säde 18
    g.beginPath(); g.moveTo(x0 + 14 * u, top + 38 * u); g.arc(x0 + 32 * u, top + 38 * u, 18 * u, Math.PI, 0); g.closePath(); g.fill();
    // Säteet
    g.lineCap = 'round'; g.lineWidth = 2.6 * u;
    for (const a of [-150, -120, -90, -60, -30]) {
      const r = (a * Math.PI) / 180, r1 = 21.5 * u, r2 = 26 * u;
      g.beginPath();
      g.moveTo(x0 + 32 * u + Math.cos(r) * r1, top + 38 * u + Math.sin(r) * r1);
      g.lineTo(x0 + 32 * u + Math.cos(r) * r2, top + 38 * u + Math.sin(r) * r2);
      g.stroke();
    }
    // Horisontti
    g.beginPath(); g.roundRect(x0 + 9 * u, top + 42 * u, 46 * u, 7 * u, 3.5 * u); g.fill();
    // Nimi merkin alla, harvennettuna
    g.font = '600 112px system-ui, -apple-system, "Segoe UI", sans-serif';
    g.textAlign = 'center';
    if ('letterSpacing' in g) g.letterSpacing = '6px';
    g.fillText('Kalentio', cx, top + S + 170);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  }
  const LOGO = 11; // kankaan koko kannen yksiköissä (merkki noin 3,6 yksikköä)
  const lidTop = 0.2 + 0.08 + 0.004; // kannen ulkopinta (paksuus + viiste) ja hiuksen verran ilmaa
  const engraveShadow = new THREE.Mesh(new THREE.PlaneGeometry(LOGO, LOGO),
    new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: engraving(true), transparent: true, opacity: 0.45, depthWrite: false }));
  const engraveMirror = new THREE.Mesh(new THREE.PlaneGeometry(LOGO, LOGO),
    new THREE.MeshPhysicalMaterial({ color: 0xffd9bd, metalness: 1, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06,
      alphaMap: engraving(false), transparent: true, depthWrite: false, envMapIntensity: 2.4 }));
  for (const [m, dy, dz] of [[engraveShadow, 0, 0.05], [engraveMirror, 0.003, 0]]) {
    m.rotation.x = -Math.PI / 2;              // kasvot ylöspäin; merkin yläreuna kohti saranaa
    m.position.set(0, lidTop + dy, (LD - 1) / 2 + 0.3 + dz);
    hinge.add(m);
  }

  // Näytön kuva piirretään koodilla: kalenterinäkymä, joka muistuttaa ajanvarausta
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 2048; screenCanvas.height = 1280;
  const g2 = screenCanvas.getContext('2d');
  // Oikea kuvakaappaus Kalention hallintanäkymästä (demotili); piirretty kalenteri on varalla, kunnes kuva latautuu
  const shot = new Image();
  shot.onload = () => { drawScreen(screen.userData.p || 0); screenTex.needsUpdate = true; };
  shot.src = new URL('assets/kalentio-hallinta.jpg', import.meta.url).href;
  // Ilmoitus "Uusi varaus": oma pieni pinta näytön päällä, jotta isoa näyttökuvaa ei tarvitse piirtää uudelleen
  const toastCanvas = document.createElement('canvas');
  toastCanvas.width = 680; toastCanvas.height = 248;
  {
    const t = toastCanvas.getContext('2d');
    const x = 40, y = 30, w = 600, h = 168;
    t.shadowColor = 'rgba(30,10,40,.30)'; t.shadowBlur = 36; t.shadowOffsetY = 14;
    t.fillStyle = '#ffffff'; t.beginPath(); t.roundRect(x, y, w, h, 26); t.fill();
    t.shadowColor = 'transparent';
    t.fillStyle = '#3b1f4a'; t.beginPath(); t.roundRect(x, y, 14, h, [26, 0, 0, 26]); t.fill();
    t.beginPath(); t.arc(x + 72, y + 62, 24, 0, Math.PI * 2); t.fill();
    t.strokeStyle = '#fff'; t.lineWidth = 6; t.lineCap = 'round'; t.lineJoin = 'round';
    t.beginPath(); t.moveTo(x + 61, y + 63); t.lineTo(x + 69, y + 71); t.lineTo(x + 84, y + 54); t.stroke();
    t.fillStyle = '#1d1020'; t.font = '600 38px system-ui, sans-serif';
    t.fillText(EN ? 'New booking' : 'Uusi varaus', x + 116, y + 76);
    t.fillStyle = '#5b5560'; t.font = '30px system-ui, sans-serif';
    t.fillText(EN ? 'Today 14:30 · Haircut' : 'Tänään 14:30 · Hiustenleikkaus', x + 116, y + 124);
  }
  function drawScreen(glow) {
    if (shot.complete && shot.naturalWidth) {
      g2.drawImage(shot, 0, 0, 2048, 1280);
      return;
    }
    g2.setTransform(2, 0, 0, 2, 0, 0);
    const W = 1024, H = 640;
    g2.fillStyle = '#0d0d0f'; g2.fillRect(0, 0, W, H);
    g2.fillStyle = '#16161a'; g2.fillRect(0, 0, W, 56); g2.fillRect(0, 56, 190, H);
    g2.fillStyle = '#e0702f'; g2.beginPath(); g2.arc(34, 28, 9, 0, Math.PI * 2); g2.fill();
    g2.fillStyle = '#ede6d6'; g2.font = '600 22px system-ui, sans-serif'; g2.fillText('Kalentio', 54, 36);
    g2.fillStyle = '#9c978c'; g2.font = '16px system-ui, sans-serif';
    ['Kalenteri', 'Varaukset', 'Palvelut', 'Asetukset'].forEach((t, i) => {
      if (i === 0) { g2.fillStyle = '#e0702f22'; g2.fillRect(12, 80, 166, 40); g2.fillStyle = '#ede6d6'; } else g2.fillStyle = '#9c978c';
      g2.fillText(t, 30, 106 + i * 52);
    });
    const days = ['Ma', 'Ti', 'Ke', 'To', 'Pe', 'La', 'Su'];
    const gx = 214, gy = 96, cw = (W - gx - 24) / 7, rh = 58;
    g2.font = '600 15px system-ui, sans-serif';
    days.forEach((d, i) => { g2.fillStyle = '#9c978c'; g2.fillText(d, gx + i * cw + 10, gy - 14); });
    g2.strokeStyle = '#ffffff12'; g2.lineWidth = 1;
    for (let i = 0; i <= 7; i++) { g2.beginPath(); g2.moveTo(gx + i * cw, gy); g2.lineTo(gx + i * cw, H - 24); g2.stroke(); }
    for (let j = 0; j <= 9; j++) { g2.beginPath(); g2.moveTo(gx, gy + j * rh); g2.lineTo(W - 24, gy + j * rh); g2.stroke(); }
    const blocks = [[0, 1, 2], [1, 3, 1], [2, 0, 2], [2, 5, 1], [3, 2, 3], [4, 1, 1], [4, 6, 2], [5, 2, 2], [0, 6, 1], [3, 7, 1]];
    blocks.forEach(([d, r, len], i) => {
      const a = i % 3 === 0 ? '#e0702f' : '#ede6d6';
      g2.fillStyle = a + (i % 3 === 0 ? 'ee' : '22');
      g2.fillRect(gx + d * cw + 5, gy + r * rh + 5, cw - 10, len * rh - 10);
      g2.fillStyle = i % 3 === 0 ? '#120a05' : '#ede6d6';
      g2.font = '600 13px system-ui, sans-serif';
      g2.fillText('Varaus', gx + d * cw + 14, gy + r * rh + 26);
    });
    if (glow > 0) { g2.fillStyle = `rgba(224,112,47,${glow * 0.12})`; g2.fillRect(0, 0, W, H); }
    g2.setTransform(1, 0, 0, 1, 0, 0);
  }
  drawScreen(0);
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.generateMipmaps = true;
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // Näyttö: musta lasi reunasta reunaan, ohuet kehykset, alareunassa leveämpi leuka ja yläreunassa kameralovi
  const LIDD = LD - 1;
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x040405, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04 });
  const bezel = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(LW - 0.45, LIDD - 0.45, 1.2), 10), glassMat);
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, -0.1, LIDD / 2);
  const SW = LW - 1.35, SH = SW / 1.6, chin = 1.0;
  const sz = 0.225 + chin + SH / 2;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(SW, SH),
    new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })
  );
  screen.rotation.x = Math.PI / 2;
  screen.position.set(0, -0.11, sz);
  // Kuparinen hehku koneen kiihtyessä: oma ohut pinta, jonka läpinäkyvyyttä muutetaan.
  // (Ennen koko 2048 px näyttökuva piirrettiin ja ladattiin näytönohjaimelle uudelleen joka ruudulla.)
  const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH),
    new THREE.MeshBasicMaterial({ color: 0xfedf6a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  glowPlane.rotation.x = Math.PI / 2;
  glowPlane.position.set(0, -0.1105, sz);
  // Heijastus näytön lasissa: lisätään vain kiilto kuvan päälle
  const gloss = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH),
    new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 0.06, metalness: 1, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 0.12 }));
  gloss.rotation.x = Math.PI / 2;
  gloss.position.set(0, -0.115, sz);
  // Kameralovi ja kamera
  const notch = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(3.3, 0.62, 0.22), 6), new THREE.MeshBasicMaterial({ color: 0x040405 }));
  notch.rotation.x = Math.PI / 2;
  notch.position.set(0, -0.12, sz + SH / 2 - 0.2);
  const cam = new THREE.Mesh(new THREE.CircleGeometry(0.09, 20), new THREE.MeshBasicMaterial({ color: 0x1b2230 }));
  cam.rotation.x = Math.PI / 2;
  cam.position.set(0, -0.125, sz + SH / 2 - 0.15);
  const toastTex = new THREE.CanvasTexture(toastCanvas);
  toastTex.colorSpace = THREE.SRGBColorSpace;
  toastTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const TW = SW * 680 / 2048, TH = SH * 248 / 1280;
  const toastMesh = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH),
    new THREE.MeshBasicMaterial({ map: toastTex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
  toastMesh.rotation.x = Math.PI / 2;
  // Oikea yläkulma: kankaan keskikohta (1668, 470) näytön pikseleinä
  const toastX = SW * (1668 - 1024) / 2048, toastZ = sz + SH * (640 - 470) / 1280;
  toastMesh.position.set(toastX, -0.112, toastZ);
  hinge.add(bezel, screen, glowPlane, gloss, notch, cam, toastMesh);
  // Puhelin läppärin vieressä: asiakkaan näkymä samasta varauksesta Kalention varaussivulla.
  // Näyttö syttyy samaan aikaan kuin läppärin ilmoitus "Uusi varaus".
  const phoneCanvas = document.createElement('canvas');
  phoneCanvas.width = 600; phoneCanvas.height = 1300;
  {
    const t = phoneCanvas.getContext('2d');
    const F = (w, px) => `${w} ${px}px system-ui, sans-serif`;
    t.fillStyle = '#f6f3f7'; t.fillRect(0, 0, 600, 1300);
    // Yläpalkki: Kalentio-merkki
    t.fillStyle = '#3b1f4a'; t.fillRect(0, 0, 600, 170);
    t.fillStyle = '#e0702f'; t.beginPath(); t.arc(70, 118, 16, Math.PI, 0); t.fill();
    t.fillStyle = '#ffffff'; t.font = F(600, 34); t.fillText('Kalentio', 100, 130);
    // Vahvistusmerkki
    t.fillStyle = '#2e9b5f'; t.beginPath(); t.arc(300, 330, 74, 0, Math.PI * 2); t.fill();
    t.strokeStyle = '#fff'; t.lineWidth = 14; t.lineCap = 'round'; t.lineJoin = 'round';
    t.beginPath(); t.moveTo(262, 332); t.lineTo(290, 360); t.lineTo(342, 304); t.stroke();
    t.textAlign = 'center'; t.fillStyle = '#1d1020'; t.font = F(700, 46);
    t.fillText(EN ? 'Booking confirmed' : 'Varaus vahvistettu', 300, 480);
    t.fillStyle = '#6a6470'; t.font = F(400, 28);
    t.fillText(EN ? 'Confirmation sent by email' : 'Vahvistus lähetetty sähköpostiin', 300, 530);
    // Varauksen tiedot kortissa
    t.textAlign = 'left';
    t.shadowColor = 'rgba(30,10,40,.12)'; t.shadowBlur = 24; t.shadowOffsetY = 8;
    t.fillStyle = '#fff'; t.beginPath(); t.roundRect(44, 590, 512, 330, 28); t.fill();
    t.shadowColor = 'transparent';
    const rows = EN ? [['Service', 'Haircut'], ['Time', 'Today 14:30'], ['Duration', '45 min']]
                    : [['Palvelu', 'Hiustenleikkaus'], ['Aika', 'Tänään 14:30'], ['Kesto', '45 min']];
    rows.forEach(([k, v], i) => {
      const y = 670 + i * 100;
      t.fillStyle = '#8a8490'; t.font = F(400, 26); t.fillText(k, 80, y);
      t.fillStyle = '#1d1020'; t.font = F(600, 34); t.fillText(v, 80, y + 42);
      if (i < 2) { t.fillStyle = '#eee9f0'; t.fillRect(80, y + 66, 440, 2); }
    });
    // Painikkeet
    t.fillStyle = '#3b1f4a'; t.beginPath(); t.roundRect(44, 970, 512, 96, 48); t.fill();
    t.fillStyle = '#fff'; t.font = F(600, 30); t.textAlign = 'center';
    t.fillText(EN ? 'Add to calendar' : 'Lisää kalenteriin', 300, 1029);
    t.fillStyle = '#3b1f4a'; t.font = F(500, 28);
    t.fillText(EN ? 'Change or cancel' : 'Muuta tai peru', 300, 1130);
  }
  const phoneTex = new THREE.CanvasTexture(phoneCanvas);
  phoneTex.colorSpace = THREE.SRGBColorSpace;
  phoneTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // iPhone Pro -tyylinen puhelin: 71,5 × 150 × 8,75 mm (1 yksikkö ≈ 1 cm), alumiinikehys,
  // ohuet tasaiset kehykset, Dynamic Island ja painikkeet kyljissä.
  const PW = 7.15, PH = 15.0, PD = 0.55, PB = 0.15;  // runko y: −PB … PD + PB
  const PT = PD + PB;                                 // lasin pinta
  const frame = mat(0xc9cbcf, 1, 0.22);               // hopeinen alumiinikehys
  const phone = new THREE.Group();
  const phoneBody = new THREE.Mesh(slab(PW, PH, 1.15, PD, PB), [mat(0x16161a, 0.2, 0.25), frame]);
  phone.add(phoneBody);
  const phoneGlass = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(PW - 0.1, PH - 0.1, 1.1), 12),
    new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }));
  phoneGlass.rotation.x = -Math.PI / 2; phoneGlass.position.y = PT + 0.003;
  const SPW = PW - 0.42, SPH = SPW * 1300 / 600;      // noin 2 mm kehykset
  const phoneScreen = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(SPW, SPH, 0.95), 12),
    new THREE.MeshBasicMaterial({ map: phoneTex, toneMapped: false, transparent: true, opacity: 0 }));
  // ShapeGeometryn UV:t ovat muotoyksiköissä: skaalataan ne välille 0…1
  { const uv = phoneScreen.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / SPW + 0.5, uv.getY(i) / SPH + 0.5); }
  phoneScreen.rotation.x = -Math.PI / 2; phoneScreen.position.y = PT + 0.006;
  const island = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(1.9, 0.56, 0.28), 10), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  island.rotation.x = -Math.PI / 2; island.position.set(0, PT + 0.009, -SPH / 2 + 0.55);
  phone.add(phoneGlass, phoneScreen, island);
  // Painikkeet: vasemmalla toimintopainike ja äänenvoimakkuus, oikealla virta ja Camera Control
  const btn = (side, z, len) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, len), frame);
    m.position.set(side * (PW / 2 + PB + 0.02), PD / 2, z);
    phone.add(m);
  };
  btn(-1, -PH / 2 + 3.0, 0.45); btn(-1, -PH / 2 + 4.3, 0.9); btn(-1, -PH / 2 + 5.5, 0.9);
  btn(1, -PH / 2 + 4.6, 1.4); btn(1, PH / 2 - 4.4, 0.75);
  // Läppärin oikealla puolella, vähintään ~1,5 yksikön rako runkoon.
  const placePhone = () => {
    // Puhelimella 3D on tekstin takana, joten sama puhelin näytetään siellä HTML:nä Kalentio-kuvan vieressä (.kphone)
    phone.visible = !matchMedia('(max-width: 800px)').matches;
    phone.position.set(LW / 2 + 6, 0, 6);
  };
  placePhone();
  matchMedia('(max-width: 800px)').addEventListener('change', placePhone);
  phone.rotation.y = 0.1;
  laptop.add(phone);
  for (const o of [base, lid, pad, space, well]) meshes.push({ mesh: o, edges: (() => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), lineMat); e.visible = false; o.add(e); return e; })() });

  /* ---------- 4. Kamerakäsikirjoitus: yksi vihje jokaista osiota kohti ---------- */
  // frame = kuinka monta yksikköä koneesta mahtuu näkyviin (koon mukaan, ei etäisyyden), polar/azim asteina,
  // shift = koneen siirto sivuun (osuus näytön leveydestä), explode = 0 koossa … 1 osina.
  const cues = [
    { frame: 62, polar: 58, azim: 25,  shift: 0.2,   explode: 0,    spin: 1 },  // alku
    { frame: 52, polar: 38, azim: -35, shift: -0.22, explode: 0,    spin: 0.6 },// palvelut (lähikuva)
    { frame: 54, polar: 74, azim: 4,   shift: 0.19,  explode: 0,    spin: 0.4, laptop: 1 },// kalentio (läppäri)
    { frame: 46, polar: 62, azim: 40,  shift: 0,     explode: 0,    spin: 1.8 },// tarina (kone keskellä sanojen välissä)
    { frame: 120, polar: 28, azim: 100, shift: 0,     explode: 0.25, spin: 1.3 },// työmme (kone kauempana korttien takana)
    { frame: 200, polar: 66, azim: 160, shift: 0.27,  explode: 1,    spin: 0.7, up: -0.29 }, // työtapa (osina, vaiheiden alla oikealla)
    { frame: 170, polar: 60, azim: 230, shift: 0.24,  explode: 0.5,  spin: 0.8, up: 0.32 }, // hinnat
    { frame: 58, polar: 52, azim: 300, shift: -0.2,  explode: 0,    spin: 1 },  // yhteys (taas koossa)
  ];
  const sections = [...document.querySelectorAll('[data-cue]')];
  let mids = [];
  function measure() {
    mids = sections.map((s) => s.offsetTop + s.offsetHeight / 2);
  }

  const smooth = (t) => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  function targetCue() {
    const center = scrollY + innerHeight / 2;
    let i = 0;
    while (i < mids.length - 1 && center > mids[i + 1]) i++;
    const a = cues[i], b = cues[Math.min(i + 1, cues.length - 1)];
    const span = (mids[i + 1] ?? mids[i] + 1) - mids[i];
    const t = smooth(Math.min(1, Math.max(0, (center - mids[i]) / span)));
    const out = {};
    for (const k of ['frame', 'polar', 'azim', 'shift', 'explode', 'spin', 'up', 'laptop']) out[k] = lerp(a[k] ?? 0, b[k] ?? 0, t);
    return out;
  }
  const cur = { ...cues[0], up: 0, laptop: 0 };
  const logoBand = document.querySelector('.logos');
  let logoAway = 0;
  const bandV = new THREE.Vector3();
  let openedAt = null; // milloin läppärin kansi aukesi (näytön herääminen ja ilmoitus)

  /* ---------- Vuorovaikutus ---------- */
  const pointer = new THREE.Vector2(), pointerSmooth = new THREE.Vector2();
  addEventListener('pointermove', (e) => {
    pointer.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  }, { passive: true });

  // Pidä pohjassa: kone kiihtyy ja kupariratas alkaa hehkua
  const powerBtn = document.getElementById('power');
  const ring = powerBtn.querySelector('.ring');
  let holding = false, power = 0, boost = 0;
  addEventListener('ww:boost', (e) => { boost = Math.min(1, Math.max(boost, e.detail || 0.3)); });
  const down = (e) => { holding = true; if (e.pointerId !== undefined) powerBtn.setPointerCapture(e.pointerId); };
  const up = () => { holding = false; };
  powerBtn.addEventListener('pointerdown', down);
  powerBtn.addEventListener('pointerup', up);
  powerBtn.addEventListener('pointercancel', up);
  powerBtn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); holding = true; } });
  powerBtn.addEventListener('keyup', up);
  powerBtn.addEventListener('blur', up);
  powerBtn.addEventListener('contextmenu', (e) => e.preventDefault());

  // Piirustustila: pinnat pois, pelkät reunaviivat näkyviin
  // Kone on oletuksena teknisenä piirustuksena: paperinvalkoiset pinnat peittävät taakse jäävät viivat,
  // näkyvät reunat mustalla ja apuviivat katkoviivoina. Painike näyttää valmiin metallisen koneen.
  const paperMat = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  for (const m of meshes) m.mesh.userData.mats = m.mesh.material;
  const setDrawing = (on) => {
    for (const { mesh, edges } of machineMeshes) {
      edges.visible = on;
      mesh.material = on ? paperMat : mesh.userData.mats;
    }
    for (const l of drawingExtras) l.visible = on;
    sparkMat.color.set(on ? 0x000000 : 0xe0b400);
  };
  setDrawing(true);
  const bpBtn = document.getElementById('blueprint');
  if (bpBtn) bpBtn.addEventListener('click', () => {
    const solid = bpBtn.getAttribute('aria-pressed') !== 'true';
    bpBtn.setAttribute('aria-pressed', String(solid));
    setDrawing(!solid);
  });

  /* ---------- Koko ja laatu ---------- */
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    measure();
  }
  addEventListener('resize', resize);
  addEventListener('load', measure);
  resize();

  // Kaikki varjostimet käännetään ennen ensimmäistä kuvaa, ettei vieritys nyi.
  if (renderer.compileAsync) renderer.compileAsync(scene, camera).catch(() => {});

  /* ---------- Osien nimet: kaksi siistiä saraketta ja ohjausviivat ---------- */
  const labelLayer = document.getElementById('labels');
  const labelSvg = labelLayer.querySelector('svg');
  const labelEls = labelTargets.map((l) => {
    const el = document.createElement('span');
    el.className = 'label';
    el.textContent = l.text;
    labelLayer.appendChild(el);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    labelSvg.appendChild(line);
    return { ...l, el, line, p: new THREE.Vector3() };
  });
  const centerV = new THREE.Vector3();
  function drawLabels(phone) {
    const show = 0; // purkunäkymän nimet kuuluivat rataskoneelle
    labelLayer.style.opacity = String(show);
    if (show <= 0) return;
    const w = innerWidth, h = innerHeight;
    const toScreen = (v) => ({ x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h });
    machine.getWorldPosition(centerV).project(camera);
    const c = toScreen(centerV);
    const cols = { left: [], right: [] };
    for (const l of labelEls) {
      l.obj.getWorldPosition(l.p).project(camera);
      l.s = toScreen(l.p);
      cols.right.push(l); // kaikki nimet oikealle: vasemmalla on sivun tekstiä
    }
    const colW = Math.min(300, w * 0.22);
    for (const [side, list] of Object.entries(cols)) {
      list.sort((a, b) => a.s.y - b.s.y);
      let lastY = -Infinity;
      for (const l of list) {
        const y = Math.max(l.s.y, lastY + 38, 112); // ei yläpalkin alle
        lastY = y;
        // sarake pysyy näytön sisällä, vaikka kone olisi reunassa
        const lw = l.el.offsetWidth + 24;
        const x = side === 'left' ? Math.max(c.x - colW, lw) : Math.min(c.x + colW, w - lw);
        l.el.style.transform = `translate(${side === 'left' ? 'calc(' + x + 'px - 100%)' : x + 'px'}, ${y - 10}px)`;
        l.el.dataset.side = side;
        const elbow = side === 'left' ? x + 12 : x - 12;
        l.line.setAttribute('points', `${l.s.x},${l.s.y} ${elbow},${y} ${side === 'left' ? x + 4 : x - 4},${y}`);
      }
    }
  }

  /* ---------- 5. Silmukka: yksi kello ohjaa kaikkea ---------- */
  const clock = new THREE.Clock();
  let time = 0, rotA = 0, frames = 0, fpsTimer = 0;
  const v = new THREE.Vector3();
  const target = new THREE.Vector3();
  const copperFace = copper[0];
  const meshRot = (rotDriver, zDriver, zDriven, theta) =>
    theta + Math.PI - (Math.PI - (theta - rotDriver) * zDriver) / zDriven;

  // Ratasparin kulma, jolla hampaat osuvat toistensa väleihin

  // Esilämmitys: läppärin varjostimet ja tekstuurit valmiiksi näytönohjaimelle joutoaikana,
  // muuten ensimmäinen näkyminen Kalentio-kohdassa nykäisee (mitattu ~0,5 s hitaalla laitteella).
  const warmUp = () => {
    const wasVisible = laptop.visible;
    laptop.visible = true;
    laptop.traverse((o) => {
      for (const m of [].concat(o.material || [])) for (const t of [m.map, m.alphaMap]) if (t) renderer.initTexture(t);
    });
    const done = renderer.compileAsync ? renderer.compileAsync(scene, camera) : renderer.compile(scene, camera);
    laptop.visible = wasVisible;
    return done;
  };
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => { try { warmUp(); } catch { /* ei kriittinen */ } }, { timeout: 4000 });

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const ease = 1 - Math.exp(-dt * (reduceMotion ? 10 : 3.2));

    // Teho: nousee pohjassa pidettäessä, laskee hitaasti
    power = Math.min(1, Math.max(0, power + (holding ? dt * 0.7 : -dt * 0.45)));
    // Sivun muut osat voivat antaa koneelle vauhtia (ww:boost, ks. fx.js): hintakortit ja viestilomake
    if (boost > 0) { power = Math.max(power, boost); boost = Math.max(0, boost - dt * 0.6); }
    ring.style.strokeDashoffset = String(119.4 * (1 - power));
    const isFull = power > 0.98;
    if (isFull !== powerBtn.classList.contains('full')) {
      powerBtn.classList.toggle('full', isFull);
      powerBtn.querySelector('.hold-label').textContent = isFull ? (EN ? 'Full speed' : 'Täysillä') : (EN ? 'Hold down' : 'Pidä pohjassa');
    }
    copperFace.emissive.setRGB(0.9, 0.3, 0.08).multiplyScalar(power * power * 0.35);

    // Kamera kohti nykyistä vihjettä
    const tc = targetCue();
    for (const k in tc) cur[k] = lerp(cur[k], tc[k], ease);
    pointerSmooth.lerp(pointer, 1 - Math.exp(-dt * 4));

    const timeScale = (reduceMotion ? 0.6 : 1) * cur.spin * (1 + power * 7);
    time += dt * timeScale;
    rotA += dt * 0.55 * timeScale;
    const rotB = meshRot(rotA, 30, 18, theta1);
    const rotC = meshRot(rotB, 18, 12, theta2);
    gears[0].mesh.rotation.y = rotA;
    gears[1].mesh.rotation.y = rotB;
    gears[2].mesh.rotation.y = rotC;

    // Purkunäkymä: ylimmät osat lähtevät ensin ja palaavat viimeisinä
    const e = cur.explode;
    for (const p of parts) {
      const delay = (1 - p.order) * 0.42;
      let t = Math.min(1, Math.max(0, (e - delay) / 0.58));
      t = t * t * (3 - 2 * t);
      p.obj.position.copy(p.base).addScaledVector(p.lift, t);
    }
    machine.position.y = reduceMotion ? 0 : Math.sin(time * 0.8) * 0.4;

    // Vaihto rataskoneesta läppäriin peräkkäin, ei päällekkäin: kone kutistuu pois (L 0–0,4), läppäri kasvaa (0,45–0,85), kansi aukeaa (0,6–1)
    const L = cur.laptop;
    // Logokaruselli: kone väistää kutistumalla, kun logorivi kulkee näytön keskiosan yli
    let away = 0;
    if (logoBand) {
      const r = logoBand.getBoundingClientRect();
      const b = (r.top + r.height / 2) / innerHeight;
      machine.getWorldPosition(bandV).project(camera);
      const wy = Number.isFinite(bandV.y) ? 0.5 - bandV.y * 0.5 : 0.5; // koneen keskikohta näytöllä (0 ylä, 1 ala); ensimmäisellä ruudulla kamera ei ole vielä paikallaan
      away = smooth(Math.min(1, Math.max(0, 1 - Math.abs(b - wy) / 0.42)));
    }
    logoAway += (away - logoAway) * ease;
    if (!Number.isFinite(logoAway)) logoAway = 0;
    const mScale = Math.max(0.001, (1 - smooth(Math.min(1, L / 0.4))) * (1 - logoAway));
    machine.scale.setScalar(mScale);
    machine.visible = false; // rataskone on korvattu sepällä (forge.js); 3D:ssä näkyy vain Kalention läppäri
    const lScale = smooth(Math.min(1, Math.max(0, (L - 0.45) / 0.4))); // alkaa vasta, kun kone on kokonaan poissa
    laptop.visible = lScale > 0.01;
    laptop.scale.setScalar(Math.max(0.001, lScale));
    laptop.position.y = (reduceMotion ? 0 : Math.sin(time * 0.8) * 0.4) - 4;
    laptop.rotation.y = -0.35 + pointerSmooth.x * 0.12 + Math.sin(time * 0.5) * 0.14;
    const open = smooth(Math.min(1, Math.max(0, (L - 0.6) / 0.4)));
    hinge.rotation.x = -open * THREE.MathUtils.degToRad(108);
    // Näyttö herää, kun kansi on auki, ja hetken päästä tulee ilmoitus uudesta varauksesta.
    const now = performance.now() / 1000; // seinäkello: koneen aika hidastuu läppärin kohdalla
    if (open > 0.8 && openedAt === null) openedAt = now;
    if (open < 0.3) openedAt = null;
    const since = openedAt === null ? -1 : now - openedAt;
    const wake = reduceMotion ? 1 : Math.min(1, Math.max(0, since / 0.7));
    const toast = reduceMotion ? 1 : smooth(Math.min(1, Math.max(0, (since - 1.6) / 0.45)));
    // Herääminen: näyttökuvan kirkkaus 0 → 1 (materiaalin väri, ei uutta piirtoa)
    screen.material.color.setScalar(0.04 + 0.9 * wake);
    toastMesh.material.opacity = toast;
    // Puhelimen näyttö syttyy heti läppärin kanssa (ei odota ilmoitusta)
    phoneScreen.material.opacity = reduceMotion ? 1 : smooth(Math.min(1, Math.max(0, since / 0.5)));
    toastMesh.position.z = toastZ + (1 - toast) * SH * 0.05;
    glowPlane.material.opacity = power * 0.08;
    machine.rotation.x = pointerSmooth.y * 0.16;
    machine.rotation.z = -pointerSmooth.x * 0.1;
    machine.rotation.y = pointerSmooth.x * 0.25;
    const lowPower = document.documentElement.classList.contains('low-power');
    sparks.visible = !reduceMotion && !lowPower;
    if (sparks.visible) updateSparks(dt, (2 + power * 40) * cur.spin * (1 - cur.explode));

    // Kamera: kehystetään koon mukaan, joten sama vihje toimii puhelimella ja näytöllä
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    let dist = cur.frame / 2 / Math.tan(vfov / 2);
    const phone = camera.aspect < 1;
    if (phone) dist /= Math.max(camera.aspect, 0.5) * 1.05;
    if (phone) dist *= 1 + cur.explode * 0.3; // osiin purettu kone tarvitsee puhelimella enemmän tilaa
    const polar = THREE.MathUtils.degToRad(cur.polar + pointerSmooth.y * 6);
    const azim = THREE.MathUtils.degToRad(cur.azim + pointerSmooth.x * 14 + (reduceMotion ? 0 : time * 2));
    target.set(0, 0, 0);
    v.setFromSphericalCoords(dist, polar, azim).add(target);
    camera.position.copy(v);
    camera.lookAt(target);
    const shift = phone ? 0 : cur.shift;
    const w = innerWidth, h = innerHeight;
    // puhelimella kone nostetaan yläosaan ja teksti jää sen alle
    const up = phone ? 0.22 + cur.explode * 0.07 : cur.up;
    camera.setViewOffset(w, h, -shift * w, up * h, w, h);

    // Kursori kääntää studiota: heijastukset liikkuvat metallin pinnalla
    scene.environmentRotation.set(pointerSmooth.y * 0.45, -pointerSmooth.x * 0.8 + time * 0.05, 0);

    drawLabels(phone);
    // 3D:ssä on enää Kalention läppäri: kun se ei näy, ei piirretä mitään eikä mitata nopeutta
    if (!laptop.visible) {
      if (drewLast) { renderer.clear(); drewLast = false; }
      frames = 0; fpsTimer = 0;
      return;
    }
    drewLast = true;
    renderer.render(scene, camera);

    // Mukautuva laatu: tarkkuutta pienennetään vain, jos laite oikeasti hidastelee, ja nostetaan takaisin,
    // kun kuvia tulee taas sujuvasti. Ensimmäiset sekunnit (varjostimien käännös) jätetään huomiotta.
    frames++; fpsTimer += dt; sinceStart += dt;
    if (fpsTimer > 2 && sinceStart > 4) {
      const fps = frames / fpsTimer;
      const floor = isPhone ? 1 : 1.25;
      if (fps < 24 && pixelRatio > 0.75) {
        slow++;
        if (slow >= 2) { pixelRatio = Math.max(0.75, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); resize(); }
      } else if (fps < 45 && pixelRatio > floor) {
        slow = 0;
        pixelRatio = Math.max(floor, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); resize();
      } else if (fps > 57 && pixelRatio < maxRatio) {
        slow = 0;
        pixelRatio = Math.min(maxRatio, pixelRatio + 0.25); renderer.setPixelRatio(pixelRatio); resize();
      } else slow = 0;
      frames = 0; fpsTimer = 0;
    }
  });
}
