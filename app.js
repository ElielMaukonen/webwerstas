// Web Werstas Oy – taustan 3D-kone.
// Kaikki osat piirretään koodilla (three.js). Ei videoita, ei 3D-malleja.
// Rakenne: 1) tekstin paljastus, 2) studio-valaistus, 3) osat, 4) kamerakäsikirjoitus, 5) silmukka.

import * as THREE from './vendor/three.module.min.js';

document.documentElement.classList.add('js');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Tekstin paljastus vierityksen mukaan ---------- */
// Otsikko pilkotaan sanoiksi, jotka nousevat porrastetusti. Ruudunlukija lukee alkuperäisen tekstin.
for (const h of document.querySelectorAll('.split')) {
  h.setAttribute('aria-label', h.textContent.trim().replace(/\s+/g, ' '));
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

// Magneettiset napit ja kallistuvat kortit: vain hiirellä, ei jos käyttäjä on vähentänyt liikettä
if (matchMedia('(pointer: fine)').matches && !reduceMotion) {
  for (const b of document.querySelectorAll('.magnetic')) {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.25, y = (e.clientY - r.top - r.height / 2) * 0.35;
      b.style.transform = `translate(${x}px, ${y}px)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  }
  for (const c of document.querySelectorAll('.tilt')) {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = `perspective(700px) rotateX(${-y * 8}deg) rotateY(${x * 10}deg) translateZ(0)`;
    });
    c.addEventListener('pointerleave', () => { c.style.transform = ''; });
  }
}

addEventListener('scroll', updateReveals, { passive: true });
addEventListener('resize', updateReveals);
updateReveals();

/* ---------- WebGL tai varasuunnitelma ---------- */
const canvas = document.getElementById('scene');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  document.documentElement.classList.add('no-webgl');
}
if (renderer) start(renderer);

function start(renderer) {
  const isPhone = matchMedia('(max-width: 800px)').matches;
  let pixelRatio = Math.min(devicePixelRatio || 1, isPhone ? 1.75 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x0a0a0a, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;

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
  panel(16, 10, 2.2, [8, 22, -24], 0xff9a5c);   // lämmin kuparinen takavalo
  panel(40, 6, 0.35, [0, -20, 0]);              // heikko täyte alhaalta
  panel(30, 12, 1.4, [6, 30, 26]);              // pehmeä etuvalo ylhäältä
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio, 0.03).texture;
  scene.environmentIntensity = 1.5;

  /* ---------- 3. Materiaalit: tasainen pinta + kiillotettu reuna ---------- */
  const mat = (color, metalness, roughness, extra = {}) =>
    new THREE.MeshPhysicalMaterial({ color, metalness, roughness, ...extra });
  const steel  = [mat(0x9aa0a6, 1, 0.42), mat(0xd2d6da, 1, 0.1)];
  const copper = [mat(0xd8723a, 1, 0.36), mat(0xf2a273, 1, 0.08)];
  const dark   = [mat(0x18181a, 0.7, 0.5, { clearcoat: 0.7, clearcoatRoughness: 0.25 }), mat(0x55555a, 1, 0.15)];
  const lineMat = new THREE.LineBasicMaterial({ color: 0xe0702f, transparent: true, opacity: 0.85 });

  const machine = new THREE.Group();
  scene.add(machine);
  const parts = [];      // { obj, base, lift, order } purkunäkymää varten
  const labelTargets = []; // { obj, text } osien nimet purkunäkymässä
  const meshes = [];     // piirustustilaa varten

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
    addPart(pivot, [centers[i].x * 0.25, 9 + i * 5, -centers[i].y * 0.25], 0.55 + i * 0.12);
    labelTargets.push({ obj: pivot, text: (i === 1 ? 'Kupariratas' : 'Ratas') + ' · ' + d.teeth + ' hammasta' });
    return { mesh, teeth: d.teeth };
  });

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
    labelTargets.push({ obj: plate, text: 'Pohjalevy' });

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
    if (i === 0) labelTargets.push({ obj: axle, text: 'Akseli' });
    const nut = new THREE.Group();
    nut.position.set(c.x, 4.6, -c.y);
    addMesh(nut, nutGeo, i === 1 ? steel : copper);
    addPart(nut, [0, 26 + i * 2, 0], 1.0);
    if (i === 2) labelTargets.push({ obj: nut, text: 'Mutteri' });
  });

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
  const LW = 32, LD = 22;
  // Hopeinen alumiini kuten MacBook Prossa: mattapintainen kuori ja hiottu reuna
  const alu = [mat(0xd2d5da, 0.55, 0.38), mat(0xeef0f2, 0.9, 0.12)];
  const keyMat = mat(0x111113, 0.2, 0.55);
  const laptop = new THREE.Group();
  laptop.visible = false;
  scene.add(laptop);

  // Runko
  const base = new THREE.Mesh(slab(LW, LD, 1.6, 1.1), alu);
  laptop.add(base);
  // Näppäimistön tumma syvennys
  const well = new THREE.Mesh(slab(27.2, 12.1, 0.6, 0.02, 0.02), mat(0x0b0b0c, 0.3, 0.8));
  well.position.set(0, 1.12, -LD / 2 + 7.35);
  laptop.add(well);
  // Näppäimistö: matala funktiorivi + 5 riviä, yksi InstancedMesh
  const cols = 14, pitch = 1.86, ks = 1.6;
  const keyGeo = slab(ks, ks, 0.25, 0.16, 0.05);
  const fnGeo = slab(ks, 0.85, 0.2, 0.16, 0.05);
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, cols * 5);
  const fnKeys = new THREE.InstancedMesh(fnGeo, keyMat, cols);
  const m4 = new THREE.Matrix4();
  const z0 = -LD / 2 + 2.2;
  for (let c = 0; c < cols; c++) { m4.makeTranslation((c - (cols - 1) / 2) * pitch, 1.2, z0); fnKeys.setMatrixAt(c, m4); }
  let n = 0;
  for (let r = 0; r < 5; r++) for (let c = 0; c < cols; c++) {
    if (r === 4 && c > 3 && c < 10) continue; // välilyönnin kohta
    m4.makeTranslation((c - (cols - 1) / 2) * pitch, 1.2, z0 + 1.45 + r * pitch);
    keys.setMatrixAt(n++, m4);
  }
  keys.count = n;
  const space = new THREE.Mesh(slab(6 * pitch - 0.26, ks, 0.25, 0.16, 0.05), keyMat);
  space.position.set(0, 1.2, z0 + 1.45 + 4 * pitch);
  laptop.add(keys, fnKeys, space);
  // Kaiutinritilät näppäimistön molemmin puolin
  const dotGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.05, 6);
  const dots = new THREE.InstancedMesh(dotGeo, mat(0x070708, 0.2, 0.9), 2 * 5 * 34);
  n = 0;
  for (const side of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 34; j++) {
    m4.makeTranslation(side * (14.65 + (i - 2) * 0.32), 1.11, -LD / 2 + 1.6 + j * 0.33 + (i % 2) * 0.16);
    dots.setMatrixAt(n++, m4);
  }
  laptop.add(dots);
  // Leveä kosketuslevy
  const pad = new THREE.Mesh(slab(15.5, 8.4, 0.7, 0.03, 0.04), mat(0xc4c7cc, 0.4, 0.22));
  pad.position.set(0, 1.11, LD / 2 - 5.2);
  laptop.add(pad);
  // Musta saranapalkki takareunassa
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, LW - 7, 20), mat(0x1a1a1c, 0.6, 0.4));
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(0, 1.4, -LD / 2 + 0.55);
  laptop.add(barrel);

  // Kansi ja näyttö. Saranan kohta on rungon takareuna.
  const hinge = new THREE.Group();
  hinge.position.set(0, 1.55, -LD / 2 + 0.5);
  laptop.add(hinge);
  const lid = new THREE.Mesh(slab(LW, LD - 1, 1.6, 0.6), alu);
  lid.position.z = (LD - 1) / 2;   // kansi kääntyy saranasta
  hinge.add(lid);

  // Näytön kuva piirretään koodilla: kalenterinäkymä, joka muistuttaa ajanvarausta
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1536; screenCanvas.height = 960;
  const g2 = screenCanvas.getContext('2d');
  // Oikea kuvakaappaus Kalention hallintanäkymästä (demotili); piirretty kalenteri on varalla, kunnes kuva latautuu
  const shot = new Image();
  shot.onload = () => { drawScreen(screen.userData.p || 0); screenTex.needsUpdate = true; };
  shot.src = 'assets/kalentio-hallinta.jpg';
  function drawScreen(glow) {
    if (shot.complete && shot.naturalWidth) {
      g2.drawImage(shot, 0, 0, 1536, 960);
      if (glow > 0) { g2.fillStyle = `rgba(224,112,47,${glow * 0.08})`; g2.fillRect(0, 0, 1536, 960); }
      return;
    }
    g2.setTransform(1.5, 0, 0, 1.5, 0, 0);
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
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 8;
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(LW - 1.5, LD - 2.4),
    new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })
  );
  // Näyttö kannen sisäpinnalle eli alapuolelle, kun kansi on kiinni
  screen.rotation.x = Math.PI / 2;
  screen.position.set(0, -0.23, (LD - 1) / 2 + 0.25);
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(LW - 0.4, LD - 1.4), new THREE.MeshBasicMaterial({ color: 0x050506 }));
  bezel.rotation.x = Math.PI / 2;
  bezel.position.set(0, -0.22, (LD - 1) / 2);
  // Kameralovi näytön yläreunassa
  const notch = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.75), new THREE.MeshBasicMaterial({ color: 0x050506 }));
  notch.rotation.x = Math.PI / 2;
  notch.position.set(0, -0.24, (LD - 1) / 2 + 0.25 + (LD - 2.4) / 2 - 0.37);
  hinge.add(bezel, screen, notch);
  for (const o of [base, lid, pad, space, well]) meshes.push({ mesh: o, edges: (() => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), lineMat); e.visible = false; o.add(e); return e; })() });

  /* ---------- 4. Kamerakäsikirjoitus: yksi vihje jokaista osiota kohti ---------- */
  // frame = kuinka monta yksikköä koneesta mahtuu näkyviin (koon mukaan, ei etäisyyden), polar/azim asteina,
  // shift = koneen siirto sivuun (osuus näytön leveydestä), explode = 0 koossa … 1 osina.
  const cues = [
    { frame: 62, polar: 58, azim: 25,  shift: 0.2,   explode: 0,    spin: 1 },  // alku
    { frame: 44, polar: 38, azim: -35, shift: -0.22, explode: 0,    spin: 0.6 },// palvelut (lähikuva)
    { frame: 58, polar: 64, azim: 24,  shift: 0.2,   explode: 0,    spin: 0.4, laptop: 1 },// kalentio (läppäri)
    { frame: 134, polar: 66, azim: 160, shift: 0,     explode: 1,    spin: 0.7, up: 0.15 }, // työtapa (osina)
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

  /* ---------- Vuorovaikutus ---------- */
  const pointer = new THREE.Vector2(), pointerSmooth = new THREE.Vector2();
  addEventListener('pointermove', (e) => {
    pointer.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  }, { passive: true });

  // Pidä pohjassa: kone kiihtyy ja kupariratas alkaa hehkua
  const powerBtn = document.getElementById('power');
  const ring = powerBtn.querySelector('.ring');
  let holding = false, power = 0;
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
  const bpBtn = document.getElementById('blueprint');
  bpBtn.addEventListener('click', () => {
    const on = bpBtn.getAttribute('aria-pressed') !== 'true';
    bpBtn.setAttribute('aria-pressed', String(on));
    for (const { mesh, edges } of meshes) {
      edges.visible = on;
      mesh.material = on ? new THREE.MeshBasicMaterial({ visible: false }) : mesh.userData.mats;
    }
  });
  for (const m of meshes) m.mesh.userData.mats = m.mesh.material;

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
    const show = phone ? 0 : Math.min(1, Math.max(0, (cur.explode - 0.55) / 0.35));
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
      (l.s.x < c.x ? cols.left : cols.right).push(l);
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

  // Ratasparin kulma, jolla hampaat osuvat toistensa väleihin
  const meshRot = (rotDriver, zDriver, zDriven, theta) =>
    theta + Math.PI - (Math.PI - (theta - rotDriver) * zDriver) / zDriven;

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const ease = 1 - Math.exp(-dt * (reduceMotion ? 10 : 3.2));

    // Teho: nousee pohjassa pidettäessä, laskee hitaasti
    power = Math.min(1, Math.max(0, power + (holding ? dt * 0.7 : -dt * 0.45)));
    ring.style.strokeDashoffset = String(119.4 * (1 - power));
    powerBtn.classList.toggle('full', power > 0.98);
    copperFace.emissive.setRGB(0.9, 0.3, 0.08).multiplyScalar(power * power * 0.35);

    // Kamera kohti nykyistä vihjettä
    const tc = targetCue();
    for (const k in tc) cur[k] = lerp(cur[k], tc[k], ease);
    pointerSmooth.lerp(pointer, 1 - Math.exp(-dt * 4));

    const timeScale = (reduceMotion ? 0.3 : 1) * cur.spin * (1 + power * 7);
    time += dt * timeScale;
    rotA += dt * 0.32 * timeScale;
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

    // Vaihto rataskoneesta läppäriin: kone kutistuu pois, läppäri kasvaa esiin ja kansi aukeaa
    const L = cur.laptop;
    const mScale = Math.max(0.001, 1 - smooth(Math.min(1, L * 1.6)));
    machine.scale.setScalar(mScale);
    machine.visible = mScale > 0.01;
    const lScale = smooth(Math.min(1, Math.max(0, (L - 0.25) / 0.5)));
    laptop.visible = lScale > 0.01;
    laptop.scale.setScalar(Math.max(0.001, lScale));
    laptop.position.y = (reduceMotion ? 0 : Math.sin(time * 0.8) * 0.4) - 4;
    laptop.rotation.y = -0.35 + pointerSmooth.x * 0.12;
    const open = smooth(Math.min(1, Math.max(0, (L - 0.45) / 0.55)));
    hinge.rotation.x = -open * THREE.MathUtils.degToRad(108);
    if (laptop.visible && Math.abs(power - (screen.userData.p ?? -1)) > 0.02) {
      screen.userData.p = power; drawScreen(power); screenTex.needsUpdate = true;
    }
    machine.rotation.x = pointerSmooth.y * 0.08;
    machine.rotation.z = -pointerSmooth.x * 0.05;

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
    const up = phone ? 0.26 + cur.explode * 0.07 : cur.up;
    camera.setViewOffset(w, h, -shift * w, up * h, w, h);

    // Kursori kääntää studiota: heijastukset liikkuvat metallin pinnalla
    scene.environmentRotation.set(pointerSmooth.y * 0.45, -pointerSmooth.x * 0.8 + time * 0.05, 0);

    renderer.render(scene, camera);
    drawLabels(phone);

    // Mukautuva laatu: jos kuvia tulee alle 40/s, pienennetään tarkkuutta
    frames++; fpsTimer += dt;
    if (fpsTimer > 2) {
      const fps = frames / fpsTimer;
      if (fps < 40 && pixelRatio > 1) {
        pixelRatio = Math.max(1, pixelRatio - 0.5);
        renderer.setPixelRatio(pixelRatio);
        resize();
      }
      frames = 0; fpsTimer = 0;
    }
  });
}
