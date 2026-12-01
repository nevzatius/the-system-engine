// Ep.1 Motherboard — görüntü testi 01 (14 sn): masa → anakarta dalış → karanlık → şehir uyanır → Spark geçer.
// Birim: santimetre. Masa üstü y=0. Anakart üst yüzeyi y=YB. Harici asset yok.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { sparkYap, bekciYap, ifadeUygula, durus, kirp, elYap, elPoz, kos } from '../../motor/karakter.js';
import { tohum, aral, yumusak, yumusak2, lerp, tuval, doku, yumusakNokta, DALGA, dalgaMalzeme, sonIslemBirikimli, halton, normalHaritasi } from '../../motor/ortak.js';

const Q = new URLSearchParams(location.search);
const W = +(Q.get('w') || 1920), H = +(Q.get('h') || 1080), MOD = Q.get('mod') || 'ana';
const rnd = tohum(47);
const R = (a, b) => a + (b - a) * rnd();

// ---------- render ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance', logarithmicDepthBuffer: false });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030405); scene.fog = new THREE.FogExp2(0x0b1018, 0);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.12;
const camera = new THREE.PerspectiveCamera(38, W / H, 0.5, 3000);
const post = sonIslemBirikimli(renderer, scene, camera, W, H);

const YB = 2.0; // anakart üst yüzeyi
const golge = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const M = (p) => new THREE.MeshStandardMaterial(p);
const add = (geo, mat, x, y, z, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const _o = new THREE.Object3D();
function yerlestir(mesh, i, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz); _o.scale.set(sx, sy, sz); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
}

// ---------- dokular ----------
const ahsap = doku(tuval(2048, 1024, (x, w, h) => {
  x.fillStyle = '#5a3520'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const y0 = R(0, h), a = R(2, 9), f = R(0.002, 0.006), ph = R(0, 6);
    x.strokeStyle = `rgba(${rnd() < .5 ? '30,15,6' : '120,72,40'},${R(.05, .22)})`; x.lineWidth = R(0.6, 3);
    x.beginPath(); for (let px = 0; px <= w; px += 16) x.lineTo(px, y0 + Math.sin(px * f + ph) * a + Math.sin(px * f * 3.7) * a * .3); x.stroke();
  }
  for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, (i + 1) * h / 9, w, 3); } // tahta derzleri
  for (let i = 0; i < 40000; i++) { x.fillStyle = `rgba(0,0,0,${R(0, .08)})`; x.fillRect(R(0, w), R(0, h), 2, 2); }
}), { tekrar: [1, 1] });

// Anakart yolları (anakart-yerel cm). Hem dokuya çizilir hem de dalga için geometri olur.
const BX = 30.5, BZ = 24.4;
const yollar = [];
function yolEkle(x1, z1, x2, z2, w, tip = 0) { yollar.push({ x1, z1, x2, z2, w, tip }); }
// kahraman yolu (Spark'ın yolu) ve yanındakiler
yolEkle(-15.1, 0.80, -3.4, 0.80, 0.16, 1); yolEkle(-15.1, 1.05, -6.6, 1.05, 0.06, 1); yolEkle(-15.1, 0.55, -8.9, 0.55, 0.06, 1);
// CPU → RAM veri yolu demetleri
for (let k = 0; k < 26; k++) { const z = -9.6 + k * 0.42; yolEkle(2.7, z, 5.0, z, 0.07); if (k % 2) yolEkle(5.6, z + .2, 7.6, z + .2, 0.05); }
// güç hattı: 8-pin'den VRM'ye
for (let k = 0; k < 5; k++) { yolEkle(-12.5 + k * .3, -10.6, -12.5 + k * .3, -9.0, 0.18, 1); yolEkle(-12.5 + k * .3, -9.0, -8.6, -9.0 + k * .05, 0.1, 1); }
// rastgele Manhattan/45° yollar
for (let i = 0; i < 240; i++) {   // rastgele yollar: aralarında bina bloklarına yer kalsın
  let x = R(-14.8, 14.8), z = R(-11.8, 11.8), w = rnd() < .15 ? R(.08, .14) : R(.03, .06);
  const n = 2 + Math.floor(rnd() * 3); let dir = Math.floor(rnd() * 8);
  for (let s = 0; s < n; s++) {
    const L = R(0.4, rnd() < .2 ? 7 : 2.5), a = dir * Math.PI / 4;
    const nx = Math.max(-15, Math.min(15, x + Math.cos(a) * L)), nz = Math.max(-12, Math.min(12, z + Math.sin(a) * L));
    yolEkle(x, z, nx, nz, w); x = nx; z = nz; dir = (dir + (rnd() < .5 ? 1 : 7)) % 8; if (dir % 2 && rnd() < .5) dir = (dir + 1) % 8;
  }
}
const TW = 4096, TH = Math.round(TW * BZ / BX), S = TW / BX;
const px = (x) => (x + BX / 2) * S, pz = (z) => (z + BZ / 2) * S;
const pcbDoku = doku(tuval(TW, TH, (x, w, h) => {
  x.fillStyle = '#145a3a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 60000; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '60,120,80'},${R(0, .05)})`; x.fillRect(R(0, w), R(0, h), 3, 3); }
  // bakır döküm bölgeleri
  for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(40,110,70,.18)'; x.fillRect(R(0, w), R(0, h), R(200, 700), R(150, 500)); }
  x.lineCap = 'round';
  for (const y of yollar) { x.strokeStyle = y.tip ? '#3a9a66' : '#2f8458'; x.lineWidth = Math.max(2, y.w * S); x.beginPath(); x.moveTo(px(y.x1), pz(y.z1)); x.lineTo(px(y.x2), pz(y.z2)); x.stroke(); }
  for (let i = 0; i < 2500; i++) { const cx = R(0, w), cy = R(0, h); x.fillStyle = '#b8963c'; x.beginPath(); x.arc(cx, cy, 5, 0, 7); x.fill(); x.fillStyle = '#102a1c'; x.beginPath(); x.arc(cx, cy, 2.2, 0, 7); x.fill(); }
  // serigrafi
  x.strokeStyle = 'rgba(235,240,230,.75)'; x.fillStyle = 'rgba(235,240,230,.8)'; x.lineWidth = 5; x.font = 'bold 44px monospace';
  const kutu = (cx, cz, sw, sd, ad) => { x.strokeRect(px(cx - sw / 2), pz(cz - sd / 2), sw * S, sd * S); if (ad) x.fillText(ad, px(cx - sw / 2), pz(cz - sd / 2) - 12); };
  kutu(-2, -3, 6.2, 6.2, 'CPU1'); kutu(3.5, 7, 4.4, 4.4, 'PCH');
  ['DIMM_A1', 'DIMM_A2', 'DIMM_B1', 'DIMM_B2'].forEach((a, i) => { x.save(); x.translate(px(5.2 + i * .9) - 20, pz(-10.6)); x.rotate(-Math.PI / 2); x.fillText(a, 0, 0); x.restore(); });
  x.font = 'bold 34px monospace'; x.fillText('C47', px(-9.25), pz(0.15)); x.fillText('BAT1', px(-10.4), pz(8.2));
  for (const [hx, hz] of [[-14.2, -11.2], [14.2, -11.2], [-14.2, 11.2], [14.2, 11.2], [6, 0]]) {
    x.fillStyle = '#c8a24a'; x.beginPath(); x.arc(px(hx), pz(hz), 0.45 * S, 0, 7); x.fill(); x.fillStyle = '#060606'; x.beginPath(); x.arc(px(hx), pz(hz), 0.2 * S, 0, 7); x.fill();
  }
}));
const kapakUst = doku(tuval(256, 256, (x, w) => {
  const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, '#d9dde2'); g.addColorStop(1, '#8f969e'); x.fillStyle = g; x.fillRect(0, 0, w, w);
  x.strokeStyle = 'rgba(40,40,45,.8)'; x.lineWidth = 6; x.beginPath(); x.moveTo(60, 128); x.lineTo(196, 128); x.moveTo(128, 60); x.lineTo(128, 196); x.moveTo(128, 128); x.lineTo(180, 76); x.stroke();
}));
function kilif(renk, serit) { return doku(tuval(512, 128, (x, w, h) => { x.fillStyle = renk; x.fillRect(0, 0, w, h); x.fillStyle = serit; x.fillRect(0, 0, 70, h);
  for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(120 + i * 40, 30, 22, 10); } x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, 8, w, 6); })); }
const kutuUst = doku(tuval(1700, 1400, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0f1420'); g.addColorStop(1, '#05070c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.save(); x.translate(w * .55, h * .45); x.rotate(-0.35);
  x.fillStyle = '#10161c'; x.fillRect(-420, -330, 840, 660); x.strokeStyle = '#38e0ff'; x.lineWidth = 4;
  for (let i = 0; i < 40; i++) { x.globalAlpha = .25 + .5 * rnd(); x.beginPath(); const y0 = -300 + i * 15; x.moveTo(-400, y0); x.lineTo(-150 + rnd() * 300, y0); x.lineTo(-100 + rnd() * 400, y0 + 60); x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = '#1d2630'; x.fillRect(-120, -120, 240, 240); x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.strokeRect(-120, -120, 240, 240);
  x.restore();
  x.fillStyle = '#ffffff'; x.font = 'bold 120px sans-serif'; x.fillText('NEXT GEN', 90, h - 230);
  x.fillStyle = '#38e0ff'; x.font = '60px sans-serif'; x.fillText('MOTHERBOARD', 96, h - 150);
}));

// ---------- oda, masa, pencere ----------
add(box(200, 4, 110), M({ map: ahsap, normalMap: normalHaritasi(ahsap.image, 4, .5), normalScale: new THREE.Vector2(.6, .6), roughness: .5, metalness: 0 }), 0, -2, 10);
add(new THREE.PlaneGeometry(900, 400), M({ color: 0x0b0d12, roughness: 1 }), 0, 80, -160).receiveShadow = true;
const pencere = new THREE.Mesh(new THREE.PlaneGeometry(150, 110), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x0d1c38).multiplyScalar(1.3) }));
pencere.position.set(70, 85, -158); scene.add(pencere);
for (let i = 0; i < 5; i++) { add(box(2.5, 110, 2), M({ color: 0x07080a }), -5 + i * 37.5, 85, -157); }
add(box(150, 2.5, 2), M({ color: 0x07080a }), 70, 85, -157);
for (let i = 0; i < 46; i++) { // dışarıdaki şehir ışıkları (DOF ile bokeh olur)
  const s = new THREE.Mesh(new THREE.SphereGeometry(R(.8, 2.2), 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(R(.07, .12), .9, .6).multiplyScalar(R(2, 6)) }));
  s.position.set(R(5, 140), R(40, 110), R(-260, -200)); scene.add(s);
}

// ---------- kasa (yan yatmış) ----------
const kasaM = M({ color: 0x1a1c20, roughness: .45, metalness: .8 });
const kasa = new THREE.Group(); scene.add(kasa);
add(box(46, .4, 46), kasaM, 5.5, 1.0 + .2, 8.5, kasa);
add(box(46, 14, .4), kasaM, 5.5, 8.1, -14.5, kasa); add(box(46, 14, .4), kasaM, 5.5, 8.1, 31.5, kasa);
add(box(.4, 14, 46), kasaM, -17.5, 8.1, 8.5, kasa); add(box(.4, 14, 46), kasaM, 28.5, 8.1, 8.5, kasa);
for (const [fx, fz] of [[-15, -12], [26, -12], [-15, 29], [26, 29]]) add(new THREE.CylinderGeometry(1.4, 1.6, 1, 16), M({ color: 0x0a0a0a, roughness: .9 }), fx, .5, fz, kasa);
add(box(9, 8, 15), M({ color: 0x15161a, roughness: .5, metalness: .6 }), 22, 5.4, 4, kasa); // PSU
add(box(16, 9, 12), M({ color: 0x202226, roughness: .5, metalness: .7 }), 10, 5.9, 23.5, kasa); // disk kafesi
const kabloM = M({ color: 0x0c0c0d, roughness: .7 });
function kablo(noktalar, r = .45) { const c = new THREE.CatmullRomCurve3(noktalar.map((p) => new THREE.Vector3(...p))); return add(new THREE.TubeGeometry(c, 80, r, 10), kabloM, 0, 0, 0, kasa); }
kablo([[18, 6, -2], [16, 7.5, -4], [15.4, YB + 1.4, -2.2]], .9);
kablo([[19, 8, 0], [10, 14, -12], [-6, 12, -13.5], [-12.4, YB + 1.2, -11.6]], .55);
kablo([[20, 6, 10], [14, 4.5, 18], [6, 4, 22]], .5);

// ---------- anakart ----------
const kart = new THREE.Group(); kart.position.set(0, YB, 0); scene.add(kart);
const pcbKenar = M({ color: 0x0b2d1e, roughness: .7 });
const pcb = add(box(BX, .16, BZ), [pcbKenar, pcbKenar, M({ map: pcbDoku, normalMap: normalHaritasi(pcbDoku.image, 3, .5), normalScale: new THREE.Vector2(.7, .7), roughness: .5, metalness: .05 }), pcbKenar, pcbKenar, pcbKenar], 0, -.08, 0, kart);
for (const [hx, hz] of [[-14.2, -11.2], [14.2, -11.2], [-14.2, 11.2], [14.2, 11.2], [6, 0]]) add(new THREE.CylinderGeometry(.35, .35, .12, 6), M({ color: 0xc9a54a, metalness: 1, roughness: .3 }), hx, .03, hz, kart);

// yollar (dalga ile yanar)
const yolMat = [dalgaMalzeme({ color: 0x1c2a25, roughness: .6, metalness: .2, emissive: 0x3fd8ff, emissiveIntensity: .7 }, { taban: .9, cesitlilik: .6, kenar: true }),
                dalgaMalzeme({ color: 0x2a2a24, roughness: .55, metalness: .25, emissive: 0xffb04a, emissiveIntensity: .9 }, { taban: 1.0, cesitlilik: .2, kenar: true })];
for (const tip of [0, 1]) {
  const ls = yollar.filter((y) => y.tip === tip);
  const im = new THREE.InstancedMesh(box(1, 1, 1), yolMat[tip], ls.length); im.receiveShadow = true;
  ls.forEach((y, i) => { const dx = y.x2 - y.x1, dz = y.z2 - y.z1, L = Math.hypot(dx, dz) + y.w;
    yerlestir(im, i, (y.x1 + y.x2) / 2, .002 + (i % 11) * .00007, (y.z1 + y.z2) / 2, -Math.atan2(dz, dx), L, .004, y.w); });
  kart.add(im);
}

// kapasitörler (kuleler)
const CPU = { x: -2, z: -3 };
const kaps = [];
for (let k = 0; k < 9; k++) kaps.push([-7.2 + k * 1.25, -9.25, 1]);            // üst sıra
for (let k = 0; k < 8; k++) kaps.push([-8.4, -8.0 + k * 1.15, 1]);              // sol sütun (son eleman z≈0.05)
kaps.push([-8.4, 1.62, 1]);                                                      // geçidin öbür yanı
for (let i = 0; i < 16; i++) kaps.push([R(-12, 12), R(3.5, 11), R(1.1, 1.4)]);   // dağınık büyük kondansatörler
{ // dağınık kondansatörler PCIe yuvalarına, PCH soğutucusuna, CMOS piline, RAM'e ya da birbirine girmesin: en yakın boş yere it (rnd kullanmaz, şehir düzeni değişmez)
  const r = (k) => .4 * k[2] + .12;
  const dolu = (x, z, k, i) => { const rr = r(k);
    if (Math.abs(x) > 14.6 - rr || z > 11.8 - rr) return true;
    if (x > -12.05 - rr && x < -3.15 + rr && z > 4.1 - rr && z < 9.9 + rr) return true;                          // PCIe bloğu (aralar dahil)
    if (x > 1.5 - rr && x < 5.5 + rr && z > 5 - rr && z < 9 + rr) return true;                                       // PCH
    if (Math.hypot(x + 9.5, z - 9.5) < 1.2 + rr) return true;                                                          // CMOS
    if (x > 4.9 - rr && x < 8.2 + rr && z < 3.4 + rr) return true;                                                     // RAM
    if (Math.hypot(x - CPU.x, z - CPU.z) < 4.9 + rr) return true;
    return kaps.some((o, j) => j !== i && (j < i || j < kaps.length - 16) && Math.hypot(x - o[0], z - o[1]) < r(o) + rr + .1); };
  for (let i = kaps.length - 16; i < kaps.length; i++) { const k = kaps[i]; if (!dolu(k[0], k[1], k, i)) continue;
    bul: for (let ad = 1; ad < 60; ad++) for (let a = 0; a < 16; a++) { const x = k[0] + Math.cos(a / 16 * Math.PI * 2) * ad * .15, z = k[1] + Math.sin(a / 16 * Math.PI * 2) * ad * .15;
      if (z > 3.3 && !dolu(x, z, k, i)) { k[0] = x; k[1] = z; break bul; } } }
}
const C47 = kaps.findIndex((k) => Math.abs(k[1] - 0.05) < .01 && k[0] === -8.4);
const kapGeo = new THREE.CylinderGeometry(.4, .4, 1, 28);
const kilif2 = (renk, serit) => doku(tuval(512, 256, (x, w, h) => {
  x.fillStyle = renk; x.fillRect(0, 0, w, h);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = serit; x.fillRect(20, 0, 70, h); x.fillStyle = renk; for (let i = 0; i < 9; i++) x.fillRect(40, 30 + i * 24, 30, 6);   // eksi işaretleri
  x.fillStyle = '#c9ced4'; x.fillRect(0, 0, w, 10); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, 10, w, 3);                          // alüminyum kenar
  x.fillStyle = 'rgba(255,255,255,.55)'; x.font = 'bold 26px monospace'; x.fillText('1000µF 6.3V', 140, 120); x.fillText('105°C', 160, 160);
  x.fillStyle = '#111'; x.fillRect(0, h - 14, w, 14); }));
const kuleBant = doku(tuval(512, 256, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 70; c++) if (rnd() < .5 - r * .06) { x.fillStyle = 'rgb(255,' + (190 + R(0, 40) | 0) + ',120)'; x.fillRect(4 + c * 7.2, 22 + r * 11, 3.5, 6); } }));
const kapMat = [dalgaMalzeme({ map: kilif2('#16204a', '#d4d9de'), roughness: .3, metalness: .15, emissive: 0xffffff, emissiveMap: kuleBant, emissiveIntensity: .9 }, { taban: 1, cesitlilik: .5 }), M({ map: kapakUst, roughness: .72, metalness: .45, color: 0xb8bcc2 }), M({ color: 0x222222 })];
const kapIm = new THREE.InstancedMesh(kapGeo, kapMat, kaps.length - 1); kapIm.castShadow = kapIm.receiveShadow = true; kart.add(kapIm);
const halka = new THREE.InstancedMesh(new THREE.TorusGeometry(.408, .007, 8, 64), dalgaMalzeme({ color: 0x222222, emissive: 0xffa040, emissiveIntensity: 1.1 }, { taban: 1, cesitlilik: .3 }), kaps.length);
kart.add(halka);
let j = 0;
kaps.forEach(([x, z, s], i) => {
  yerlestir(halka, i, x, .006, z, 0, s, s, s, -Math.PI / 2);
  if (i === C47) return; yerlestir(kapIm, j++, x, .5 * s * 1.0, z, R(0, 6), s, s, s);
});
// C47: Bekçinin kulesi — eski, soluk bronz kılıf
const c47 = add(kapGeo, [M({ map: kilif('#4a3420', '#8f7a52'), roughness: .65, metalness: .1 }), M({ map: kapakUst, roughness: .6, metalness: .6, color: 0xd8cdb8 }), M({ color: 0x222222 })], kaps[C47][0], .5, kaps[C47][1], kart);
c47.rotation.y = 2.2;

// bobinler ve mosfetler (şehir blokları)
const bobinler = [];
for (let k = 0; k < 8; k++) bobinler.push([-6.6 + k * 1.2, -8.0]);
for (let k = 0; k < 7; k++) bobinler.push([-7.2, -6.9 + k * 1.0]);
const bobIm = new THREE.InstancedMesh(box(.95, .65, .82), M({ color: 0x5d6066, roughness: .55, metalness: .45 }), bobinler.length);
bobinler.forEach(([x, z], i) => yerlestir(bobIm, i, x, .325, z)); golge(bobIm); kart.add(bobIm);
const mosIm = new THREE.InstancedMesh(box(.5, .12, .6), M({ color: 0x0d0d0f, roughness: .35, metalness: .2 }), bobinler.length * 2);
bobinler.forEach(([x, z], i) => { const sol = z > -7.5; yerlestir(mosIm, i * 2, sol ? x + .9 : x - .3, .06, sol ? z - .3 : z + .9); yerlestir(mosIm, i * 2 + 1, sol ? x + .9 : x + .3, .06, sol ? z + .3 : z + .9); });
golge(mosIm); kart.add(mosIm);

// CPU soketi + soğutucu (Saray) + fan (Yel değirmeni)
const altin = dalgaMalzeme({ color: 0x2a2a2a, roughness: .4, metalness: .6, emissive: 0xffb050, emissiveIntensity: .6 }, { taban: 1, cesitlilik: .1 });
add(box(4.8, .3, 4.8), M({ color: 0x15161a, roughness: .6 }), CPU.x, .15, CPU.z, kart);
add(box(5.0, .06, 5.0), altin, CPU.x, .33, CPU.z, kart);
const alu = M({ color: 0xaab1b9, roughness: .5, metalness: .9 });
add(new THREE.CylinderGeometry(1.5, 1.5, 3, 32), alu, CPU.x, .36 + 1.5, CPU.z, kart);
const kanat = new THREE.InstancedMesh(box(3.0, 2.7, .07), alu, 72); golge(kanat);
for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, r = 3.0; yerlestir(kanat, i, CPU.x + Math.cos(a) * r, .36 + 1.35, CPU.z + Math.sin(a) * r, -a); }
kart.add(kanat);
const fan = new THREE.Group(); fan.position.set(CPU.x, .36 + 3.05, CPU.z); kart.add(fan);
const siyahPl = M({ color: 0x101012, roughness: .55, metalness: .1 });
add(new THREE.CylinderGeometry(4.6, 4.6, .9, 48, 1, true), siyahPl, 0, .45, 0, fan).material.side = THREE.DoubleSide;
const pervane = new THREE.Group(); pervane.position.y = .45; fan.add(pervane);
add(new THREE.CylinderGeometry(1.3, 1.3, .7, 32), siyahPl, 0, 0, 0, pervane);
add(new THREE.CylinderGeometry(.9, .9, .02, 32), M({ color: 0x6f747b, roughness: .75, metalness: .2 }), 0, .36, 0, pervane);
for (let i = 0; i < 7; i++) { const b = add(box(3.1, .06, 1.5), siyahPl, 0, 0, 0, pervane); const a = i / 7 * Math.PI * 2;
  b.position.set(Math.cos(a) * 2.85, 0, Math.sin(a) * 2.85); b.rotation.set(0, -a, .45); }
const sarayIsik = new THREE.PointLight(0xffa24a, 0, 14, 2); sarayIsik.position.set(CPU.x - 3.2, .9, CPU.z + 2.6); kart.add(sarayIsik);

// RAM yuvaları ve modülleri (Ambarlar)
for (let i = 0; i < 4; i++) {
  const x = 5.2 + i * .9; add(box(.6, .7, 13.6), siyahPl, x, .35, -3.8, kart);
  for (const zz of [-10.75, 3.15]) add(box(.6, .9, .5), M({ color: 0xd9cfb0, roughness: .6 }), x, .45, zz, kart);
  if (i % 2 === 0) {
    add(box(.13, 3.0, 13.3), M({ color: 0x0f4a2c, roughness: .5 }), x, .7 + 1.5, -3.8, kart);
    const cip = new THREE.InstancedMesh(box(.08, 1.0, 1.15), M({ color: 0x111113, roughness: .4 }), 16); golge(cip);
    for (let c = 0; c < 8; c++) { yerlestir(cip, c, x + .1, 2.4, -9.6 + c * 1.6); yerlestir(cip, 8 + c, x - .1, 2.4, -9.6 + c * 1.6); } kart.add(cip);
  }
}
// PCH soğutucu, PCIe yuvaları, CMOS pili (Ay), G/Ç bloğu, güç konektörleri
add(box(4, .5, 4), alu, 3.5, .45, 7, kart);
for (let i = 0; i < 7; i++) add(box(4, .5, .12), alu, 3.5, .95, 5.3 + i * .57, kart);
for (const z of [4.5, 7.0]) add(box(8.9, .75, .8), siyahPl, -7.6, .375, z, kart);
add(box(5.0, .75, .8), siyahPl, -5.65, .375, 9.5, kart);   // 3. yuva kısa: CMOS pilinin (Ay) üstünden geçmesin
add(new THREE.CylinderGeometry(1.2, 1.2, .3, 40), siyahPl, -9.5, .15, 9.5, kart);
const ay = add(new THREE.CylinderGeometry(1.0, 1.0, .32, 48), M({ color: 0xe8ecf0, roughness: .18, metalness: 1 }), -9.5, .32, 9.5, kart);
const gc = M({ color: 0x2b2e33, roughness: .4, metalness: .85 });
add(box(2.3, 3.6, 13.5), gc, -14.1, 1.8, -4.75, kart);
add(box(1.8, .9, .9), M({ color: 0xe8e4da, roughness: .5 }), -12.5, .45, -11.3, kart);
add(box(1.0, 1.0, 5.4), M({ color: 0xe8e4da, roughness: .5 }), 14.2, .5, -2, kart);
// küçük SMD parçalar (evler)
const smdIm = new THREE.InstancedMesh(box(1, 1, 1), M({ color: 0x1a1a1a, roughness: .45, metalness: .3 }), 1400); smdIm.receiveShadow = true;
const smdIm2 = new THREE.InstancedMesh(box(1, 1, 1), M({ color: 0xb08a5a, roughness: .5, metalness: .2 }), 1400); smdIm2.receiveShadow = true;
const bos = (x, z) => Math.hypot(x - CPU.x, z - CPU.z) < 4.9 || (x > 4.7 && x < 8.4 && z > -11 && z < 3.4) || (x < -12.8 && z < 2.2) || Math.abs(z - .8) < .5
  || (x > -12.95 && x < -11.25 && z > .85 && z < 3.3) || Math.hypot(x + 8.15, z - .55) < .38 || Math.hypot(x + 6.3, z - 2.0) < .85 || (x > -12.95 && x < -12.4 && z > -1 && z < 2.2) || (x > 5.15 && x < 6.35 && z > 3.3 && z < 5.3)   // Bekçi avlusu, Çan kulesi, Kapı meydanı, Ambar kuyruğu                                   // kameranın indiği yer
  || kaps.some(([cx, cz, s]) => Math.hypot(x - cx, z - cz) < .55 * s) || bobinler.some(([bx, bz]) => Math.abs(x - bx) < .7 && Math.abs(z - bz) < .6)
  || (z > 4.0 && z < 10 && x > -12.2 && x < -3.0 && [4.5, 7, 9.5].some((pz) => Math.abs(z - pz) < .55)) || Math.hypot(x + 9.5, z - 9.5) < 1.4
  || (x > 1.3 && x < 5.7 && z > 4.8 && z < 9.2) || (x < -12.8 && z < -10.5) || (x > 13.5 && Math.abs(z + 2) < 3);
// ---------- DOLULUK HARİTASI: yollar, binalar ve parçalar iç içe girmesin ----------
const IG = .04, IGW = Math.ceil(BX / IG), IGH = Math.ceil(BZ / IG), isgal = new Uint8Array(IGW * IGH);
const igx = (x) => Math.floor((x + BX / 2) / IG), igz = (z) => Math.floor((z + BZ / 2) / IG);
function alanDolu(x, z, hx, hz) { for (let a = igx(x - hx); a <= igx(x + hx); a++) for (let b = igz(z - hz); b <= igz(z + hz); b++) {
  if (a < 0 || b < 0 || a >= IGW || b >= IGH || isgal[b * IGW + a]) return true; } return false; }
function alanIsaretle(x, z, hx, hz) { for (let a = Math.max(0, igx(x - hx)); a <= Math.min(IGW - 1, igx(x + hx)); a++) for (let b = Math.max(0, igz(z - hz)); b <= Math.min(IGH - 1, igz(z + hz)); b++) isgal[b * IGW + a] = 1; }
for (const y of yollar) { const L = Math.hypot(y.x2 - y.x1, y.z2 - y.z1), n = Math.ceil(L / .02); for (let i = 0; i <= n; i++) alanIsaretle(lerp(y.x1, y.x2, i / n), lerp(y.z1, y.z2, i / n), y.w / 2 + .005, y.w / 2 + .005); }
function yerBul(kosul, hx, hz, uret) { for (let n = 0; n < 900; n++) { const [x, z] = uret(); if (!bos(x, z) && kosul(x, z) && !alanDolu(x, z, hx, hz)) { alanIsaretle(x, z, hx, hz); return [x, z]; } } return null; }
let yerlesmeyen = 0;
// Yaklaştıkça kartın içinden yükselen her şey (2D harita → 3D şehir)
const buyuyen = [];
for (let i = 0, n1 = 0, n2 = 0; i < 1000; i++) {   // dolgu parçalar: binalara yer kalsın diye az
  const im = i % 2 ? smdIm : smdIm2, k = i % 2 ? n1++ : n2++, s = R(.6, 1.4);
  const yer = yerBul(() => true, .08 * s + .003, .08 * s + .003, () => [R(-15, 15), R(-12, 12)]);
  if (!yer) { yerlestir(im, k, 0, -5, 0, 0, 0, 0, 0); yerlesmeyen++; continue; }
  buyuyen.push({ im, k, x: yer[0], z: yer[1], ry: rnd() < .5 ? 0 : Math.PI / 2, sx: .16 * s, sy: .06 * s, sz: .08 * s, d: rnd() });
}
kart.add(smdIm, smdIm2);
// şehir katmanı — ÖLÇEK MERDİVENİ: 1 kat = KAT cm. Spark ≈ 1,5 kat. Binalar 2–26 kat. Kapasitör kuleleri ≈ 80+ kat.
const SAKIN = .0235, KAPI = SAKIN * 1.25, KAT = .04;   // insan ölçüsü kuralı: kat = kapı × 1,35
const cepheTuval = (duvar, cerceve) => tuval(64, 128, (x, w, h) => { x.fillStyle = duvar; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) { x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(0, 3 + r * 16, w, 2); }
  for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { x.fillStyle = cerceve; x.fillRect(5 + c * 15, 5 + r * 16, 10, 11); x.fillStyle = '#14171c'; x.fillRect(6 + c * 15, 6 + r * 16, 8, 9); } });
const isikTuval = tuval(64, 128, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) if (rnd() < .45) { x.fillStyle = rnd() < .86 ? 'rgb(255,' + (185 + R(0, 50) | 0) + ',' + (100 + R(0, 60) | 0) + ')' : '#9fd8ff'; x.fillRect(6 + c * 15, 6 + r * 16, 8, 9); } });
const blokTuval = cepheTuval('#c9c3b8', '#8d877c'), evTuval = cepheTuval('#d8cdb8', '#6b4a36');
function katMat(tuv, katSayisi, yatay = 1) {   // doku tekrarı kat sayısına göre: her binada kat boyu aynı
  const t1 = doku(tuv, { tekrar: [yatay, katSayisi / 8] }), t2 = doku(isikTuval, { tekrar: [yatay, katSayisi / 8] });
  return dalgaMalzeme({ map: t1, normalMap: normalHaritasi(tuv, 2.5, 1, [yatay, katSayisi / 8]), normalScale: new THREE.Vector2(1, 1), roughness: .8, metalness: .05, emissive: 0xffffff, emissiveMap: t2, emissiveIntensity: .75 }, { taban: 1, cesitlilik: .85 });
}
const catiDuz = M({ color: 0x3a3d42, roughness: .9 }), catiKiremit = M({ color: 0x8a4a34, roughness: .75 });
const PALET = [0xffffff, 0xf0d9c4, 0xc98f74, 0xb7c0c9, 0xd9d0a8, 0xa9b8a4, 0xe2b9a0].map((c) => new THREE.Color(c));
const yakinlik = (x, z) => Math.exp(-Math.hypot(x - CPU.x, z - CPU.z) / 7);
const caddeBolgesi = () => [R(-15, -2.5), R(-3.5, 4.5)];             // kameranın gördüğü bölge daha yoğun
function sec(kosul, yogun = .65) { let x, z, n = 0;
  do { [x, z] = rnd() < yogun ? caddeBolgesi() : [R(-14.6, 14.6), R(-11.8, 11.8)]; n++; } while ((bos(x, z) || !kosul(x, z)) && n < 500); return [x, z]; }
const guncellenecek = new Set([smdIm, smdIm2]);
function grup(geo, mat, n) { const im = new THREE.InstancedMesh(geo, mat, n); im.castShadow = im.receiveShadow = true; kart.add(im); guncellenecek.add(im); return im; }
const depoIm = grup(new THREE.CylinderGeometry(.5, .5, 1, 12), M({ color: 0x6d6a64, roughness: .7, metalness: .3 }), 1500);
const antenIm = grup(new THREE.CylinderGeometry(.5, .5, 1, 6), M({ color: 0x8a8f96, metalness: .6, roughness: .5 }), 120);
const isaretMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
const isaretIm = grup(new THREE.SphereGeometry(1, 10, 8), isaretMat, 120); isaretIm.castShadow = false;
let nDepo = 0, nAnten = 0;

// bloklar: 4 / 7 / 12 katlı sınıflar + 26 katlı kuleler
const SINIF = [{ kat: 4, n: 600, w: [.16, .32] }, { kat: 7, n: 520, w: [.2, .38] }, { kat: 12, n: 220, w: [.22, .4], yakin: .25 }, { kat: 18, n: 40, w: [.26, .34], kule: true }];
for (const S of SINIF) {
  const mat = katMat(blokTuval, S.kat, 2), im = grup(box(1, 1, 1), [mat, mat, catiDuz, catiDuz, mat, mat], S.n);
  for (let i = 0; i < S.n; i++) {
    const sx = R(...S.w), sz = R(...S.w), ry = rnd() < .85 ? 0 : R(0, 1.5), yari = ry ? Math.max(sx, sz) * .72 + .006 : 0;
    const yogun = S.kule ? .5 : .65, uret = () => (rnd() < yogun ? caddeBolgesi() : [R(-14.6, 14.6), R(-11.8, 11.8)]);
    const yer = yerBul(S.kule ? (x, z) => { const d = Math.hypot(x - CPU.x, z - CPU.z); return d > 5.2 && d < 10; } : (x, z) => !S.yakin || rnd() < S.yakin + yakinlik(x, z),
      yari || sx / 2 + .003, yari || sz / 2 + .003, uret);
    im.setColorAt(i, PALET[Math.floor(rnd() * (S.kule ? 3 : PALET.length))]);
    if (!yer) { yerlestir(im, i, 0, -5, 0, 0, 0, 0, 0); yerlesmeyen++; continue; }
    const [x, z] = yer;
    const b = { im, k: i, x, z, ry, sx, sy: S.kat * KAT, sz, d: S.kule ? rnd() * .7 : rnd(), cocuk: [] };
    if (S.kule) b.cocuk.push({ im: antenIm, k: nAnten, ox: 0, oz: 0, dy: .05, sx: .006, sy: .1, sz: .006 }, { im: isaretIm, k: nAnten++, ox: 0, oz: 0, dy: .102, sx: .008, sy: .008, sz: .008 });
    else if (S.kat >= 7 && rnd() < .4 && nDepo < 1500) { const s = R(.025, .042); b.cocuk.push({ im: depoIm, k: nDepo++, ox: R(-.3, .3) * b.sx, oz: R(-.3, .3) * b.sz, dy: s * .7, sx: s, sy: s * 1.4, sz: s }); }
    buyuyen.push(b);
  }
  im.instanceColor.needsUpdate = true;
}
// üçgen çatılı 2 katlı evler (saraydan uzak mahalleler)
const evGeo = (() => { const g1 = box(1, .62, 1); g1.translate(0, -.19, 0);
  const sekil = new THREE.Shape([new THREE.Vector2(-.56, 0), new THREE.Vector2(.56, 0), new THREE.Vector2(0, .38)]);
  const g2 = new THREE.ExtrudeGeometry(sekil, { depth: 1.08, bevelEnabled: false }); g2.translate(0, .12, -.54);
  return mergeGeometries([g1.toNonIndexed(), g2.toNonIndexed()], true); })();
const evMat = katMat(evTuval, 2, 1), evN = 900, evIm = grup(evGeo, [evMat, catiKiremit], evN);
for (let i = 0; i < evN; i++) {
  evIm.setColorAt(i, PALET[Math.floor(rnd() * PALET.length)]);
  const s = R(.13, .2), szE = s * R(1.0, 1.5), yari = Math.max(s, szE) / 2 + .01;
  const yer = yerBul((x, z) => yakinlik(x, z) < .42, yari, yari, () => (rnd() < .55 ? caddeBolgesi() : [R(-14.6, 14.6), R(-11.8, 11.8)]));
  if (!yer) { yerlestir(evIm, i, 0, -5, 0, 0, 0, 0, 0); yerlesmeyen++; continue; }
  buyuyen.push({ im: evIm, k: i, x: yer[0], z: yer[1], ry: Math.floor(rnd() * 4) * Math.PI / 2 + R(-.08, .08), sx: s, sy: 2 * KAT / .62, sz: szE, d: rnd() });
}
evIm.instanceColor.needsUpdate = true;
// sokak lambaları: ana cadde boyunca iki sıra (≈ 2 kat boyunda)
const direkIm = grup(new THREE.CylinderGeometry(.5, .5, 1, 6), M({ color: 0x24262a, metalness: .5, roughness: .5 }), 100);
const lambaBasIm = grup(new THREE.SphereGeometry(1, 10, 8), dalgaMalzeme({ color: 0x111111, emissive: 0xffc27a, emissiveIntensity: 1.6 }, { taban: 1, cesitlilik: .1 }), 100);
lambaBasIm.castShadow = false;
{ let i = 0; for (let x = -12.3; x < -8.7 && i < 100; x += .24) for (const zz of [.8 - .099, .8 + .099]) { if (i >= 100) break;
  buyuyen.push({ im: direkIm, k: i, x, z: zz, ry: 0, sx: .004, sy: SAKIN * 2.5, sz: .004, d: R(.2, .5), cocuk: [{ im: lambaBasIm, k: i, ox: 0, oz: 0, dy: .004, sx: .008, sy: .008, sz: .008 }] }); i++; } }
for (const im of [depoIm, antenIm, isaretIm, direkIm, lambaBasIm]) for (let i = 0; i < im.count; i++) yerlestir(im, i, 0, -5, 0, 0, 0, 0, 0);

let sonG = -1;
function buyut(G) {
  if (Math.abs(G - sonG) < 1e-4) return; sonG = G;
  for (const b of buyuyen) {
    const g = yumusak(Math.min(1, Math.max(0, (G - b.d * .6) / .4)));
    const ust = -.006 + (b.sy + .006) * g; yerlestir(b.im, b.k, b.x, ust - b.sy / 2, b.z, b.ry, b.sx, b.sy, b.sz);
    if (b.cocuk) for (const c of b.cocuk) { const v = g > .97 ? 1 : 0; yerlestir(c.im, c.k, b.x + c.ox, ust + c.dy, b.z + c.oz, 0, c.sx * v, c.sy * v, c.sz * v); }
  }
  for (const im of guncellenecek) im.instanceMatrix.needsUpdate = true;
}

// ---------- MEKÂN: Bakır Cadde (Copper Street) + Bekçi kulesi C47 ----------
// Senaryo: Sahne 1 (Spark'ın koşusu), 2 (Bekçi), 3 (günlük hayat). Cadde ekseni z = CZ, x: CX0 → CX1. Kule C47 caddenin sonunda.
const CZ = .8, CX0 = -12.45, CX1 = -8.95, YOL_Y = .08, KALDIRIM = .04;
const beton = M({ color: 0x8e9196, roughness: .85, metalness: 0, normalMap: normalHaritasi(tuval(256, 256, (x, w, h) => { x.fillStyle = '#888'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) { x.fillStyle = '#555'; x.fillRect(i * 32, 0, 2, h); } for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${rnd() < .5 ? 0 : 255},${rnd() < .5 ? 0 : 255},${rnd() < .5 ? 0 : 255},.15)`; x.fillRect(R(0, w), R(0, h), 2, 2); } }), 2, 1, [30, 1]) });
for (const yan of [-1, 1]) add(box(CX1 - CX0, .003, KALDIRIM), beton, (CX0 + CX1) / 2, .0015, CZ + yan * (YOL_Y + KALDIRIM / 2), kart).castShadow = false;
// yaya geçitleri
const zebra = new THREE.InstancedMesh(box(1, 1, 1), M({ color: 0xd9d6cc, roughness: .7 }), 40); zebra.receiveShadow = true; kart.add(zebra);
{ let n = 0; for (const gx of [-11.05, -9.85]) for (let i = 0; i < 9; i++) yerlestir(zebra, n++, gx, .0045, CZ - YOL_Y + .009 + i * .0178, 0, .03, .001, .009);
  for (let i = n; i < 40; i++) yerlestir(zebra, i, 0, -5, 0, 0, 0, 0, 0); }

// vitrin (3 ışık rengi), tente, tabela (8 dükkân)
const vitrinTuval = (ic) => tuval(128, 64, (x, w, h) => { x.fillStyle = '#1b1d21'; x.fillRect(0, 0, w, h); x.fillStyle = ic; x.fillRect(8, 10, w - 16, h - 18);
  x.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 0; i < 3; i++) x.fillRect(8, 22 + i * 12, w - 16, 3); for (let i = 0; i < 5; i++) x.fillRect(14 + i * 22, 30, 8, 26); x.fillStyle = '#1b1d21'; x.fillRect(w / 2 - 1, 10, 3, h - 18); });
const vitrinler = ['#ffd49a', '#bfe6ff', '#d6ffb8'].map((ic) => { const tv = vitrinTuval(ic); return grup(box(1, 1, 1),
  dalgaMalzeme({ map: doku(tv), emissive: 0xffffff, emissiveMap: doku(tv), emissiveIntensity: 1.1, roughness: .2, metalness: .1 }, { taban: 1, cesitlilik: .3 }), 40); });
const tenteIm = grup(box(1, 1, 1), M({ roughness: .8 }), 120);
const DUKKAN = ['CACHE CAFE', 'PACKET POST', 'BIT BAKERY', 'VOLT BAR', 'RAM & SONS', 'ROM BOOKS', 'PIXEL PHOTO', 'OHM HOTEL'];
const tabelalar = DUKKAN.map((ad, i) => { const tv = tuval(256, 64, (x, w, h) => { x.fillStyle = ['#2b1a12', '#10202b', '#2a1020', '#13261a'][i % 4]; x.fillRect(0, 0, w, h);
  x.strokeStyle = '#e8c88a'; x.lineWidth = 4; x.strokeRect(4, 4, w - 8, h - 8); x.fillStyle = ['#ffd9a0', '#9fe0ff', '#ffb0c8', '#c8ffb0'][i % 4]; x.font = 'bold 30px serif'; x.textAlign = 'center'; x.fillText(ad, w / 2, 43); });
  return grup(box(1, 1, 1), dalgaMalzeme({ map: doku(tv), emissive: 0xffffff, emissiveMap: doku(tv), emissiveIntensity: 1.3, roughness: .5 }, { taban: 1, cesitlilik: .1 }), 30); });
const TENTE = [0x8c2a24, 0x24506b, 0x2f5a34, 0x7a5a20, 0x5a2a5a].map((c) => new THREE.Color(c));
const caddeSinif = new Map(), sayac = { v: [0, 0, 0], t: 0, s: new Array(8).fill(0) };
function caddeGrubu(kat) { if (!caddeSinif.has(kat)) { const m = katMat(blokTuval, kat, 2); caddeSinif.set(kat, { im: grup(box(1, 1, 1), [m, m, catiDuz, catiDuz, m, m], 60), n: 0 }); } return caddeSinif.get(kat); }
for (const yan of [-1, 1]) for (let x = CX0 + .02; x < CX1 - .05;) {
  const w = R(.15, .28), d = R(.2, .32), kat = [3, 4, 5, 5, 7, 7, 9, 12][Math.floor(rnd() * 8)], sy = kat * KAT;
  const cx = x + w / 2, cz = CZ + yan * (YOL_Y + KALDIRIM + d / 2 + .002), on = -yan * (d / 2 + .0016);   // on: caddeye bakan cephe
  if (Math.abs(cx - (-11.05)) < .1 || Math.abs(cx - (-9.85)) < .1) { x += .12; continue; }               // geçit ağzını boş bırak
  const G = caddeGrubu(kat); G.im.setColorAt(G.n, PALET[Math.floor(rnd() * PALET.length)]);
  const b = { im: G.im, k: G.n++, x: cx, z: cz, ry: 0, sx: w, sy, sz: d, d: rnd() * .5, cocuk: [] };
  const vi = Math.floor(rnd() * 3), si = Math.floor(rnd() * 8);
  b.cocuk.push({ im: vitrinler[vi], k: sayac.v[vi]++, ox: 0, oz: on, dy: KAT * .42 - sy, sx: w * .86, sy: KAT * .7, sz: .003 });
  tenteIm.setColorAt(sayac.t, TENTE[Math.floor(rnd() * TENTE.length)]);
  b.cocuk.push({ im: tenteIm, k: sayac.t++, ox: 0, oz: on - yan * .015, dy: KAT * .86 - sy, sx: w * .9, sy: .003, sz: .03 });
  if (rnd() < .7) b.cocuk.push({ im: tabelalar[si], k: sayac.s[si]++, ox: 0, oz: on - yan * .001, dy: KAT * 1.12 - sy, sx: w * .78, sy: KAT * .3, sz: .002 });
  buyuyen.push(b); x += w + R(.001, .006);
}
for (const im of [...vitrinler, tenteIm, ...tabelalar]) for (let i = 0; i < im.count; i++) yerlestir(im, i, 0, -5, 0, 0, 0, 0, 0);
for (const G of caddeSinif.values()) { G.im.count = G.n; G.im.instanceColor.needsUpdate = true; }
tenteIm.instanceColor.needsUpdate = true;

// Bekçi avlusu: Arnavut kaldırımı (taş ≈ 0,3 sakin), yolların üstüne oturan yükseltilmiş meydan
{ const tasT = tuval(512, 512, (x, w, h) => { x.fillStyle = '#1c1a17'; x.fillRect(0, 0, w, h);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const o = (r % 2) * 32, g = 95 + R(-25, 30) | 0;
      x.fillStyle = `rgb(${g + 12},${g + 4},${g - 6})`; x.beginPath(); x.roundRect(c * 64 + o + 4 + R(-2, 2), r * 64 + 4 + R(-2, 2), 56, 56, 16); x.fill();
      const gr = x.createRadialGradient(c * 64 + o + 26, r * 64 + 24, 4, c * 64 + o + 32, r * 64 + 32, 34); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = gr; x.fill(); } });
  const tekrar = [24, 14];
  const tas = M({ map: doku(tasT, { tekrar }), normalMap: normalHaritasi(tasT, 5, 1, tekrar), normalScale: new THREE.Vector2(1.2, 1.2), roughness: .8, color: 0xb8ab98 });
  const avlu = add(new THREE.BoxGeometry(.76, .0045, .43), [beton, beton, tas, beton, beton, beton], -8.17, .00225, .465, kart); avlu.castShadow = false; }
// Bekçi kulübesi: C47'nin dibinde, caddeye bakan 2 katlı küçük ev, kapı ve kapı lambası
{ const kx = kaps[C47][0], kz = kaps[C47][1] + .4 + .105;
  const kulube = new THREE.Group(); kulube.position.set(kx, 0, kz); kart.add(kulube);
  add(box(.26, 2 * KAT, .2), [katMat(evTuval, 2, .6), katMat(evTuval, 2, .6), catiKiremit, catiDuz, katMat(evTuval, 2, .6), katMat(evTuval, 2, .6)], 0, KAT, 0, kulube);
  const cati = add(new THREE.CylinderGeometry(.001, .2, .07, 4), catiKiremit, 0, 2 * KAT + .035, 0, kulube); cati.rotation.y = Math.PI / 4; cati.scale.set(1, 1, .8);
  add(box(KAPI * .6, KAPI, .004), M({ color: 0x4a2c1a, roughness: .7 }), 0, KAPI / 2, .101, kulube);
  const kl = add(new THREE.SphereGeometry(.006, 10, 8), dalgaMalzeme({ color: 0x111111, emissive: 0xffb060, emissiveIntensity: 2 }, { taban: 1, cesitlilik: 0 }), .022, KAPI * 1.15, .106, kulube); kl.castShadow = false;
  kulube.userData.buyu = true; kulube.scale.setScalar(.0001);
  window.__kulube = kulube; }

// ---------- masa eşyaları ----------
const lamba = new THREE.Group(); scene.add(lamba);
const pirinc = M({ color: 0xb08a4a, roughness: .3, metalness: 1 });
add(new THREE.CylinderGeometry(7, 7.5, 2, 48), pirinc, 40, 1, -24, lamba);
const kol = (a, b, r = .7) => { const c = new THREE.LineCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b)); add(new THREE.TubeGeometry(c, 2, r, 12), pirinc, 0, 0, 0, lamba); };
kol([40, 2, -24], [36, 40, -32]); kol([36, 40, -32], [18, 48, -12]);
const basP = new THREE.Vector3(16, 46.5, -9.5);
const sapka = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 9, 10, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0xb08a4a, roughness: .35, metalness: 1, side: THREE.DoubleSide }));
const lyon = new THREE.Vector3(-4, 2, 6).sub(basP).normalize();
sapka.position.copy(basP); sapka.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), lyon); sapka.castShadow = true; lamba.add(sapka);
const ampul = new THREE.Mesh(new THREE.SphereGeometry(2.0, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe2a8).multiplyScalar(3) }));
ampul.position.copy(basP).addScaledVector(lyon, 1.5); lamba.add(ampul);
// kupa
const kupa = new THREE.Group(); kupa.position.set(-30, 0, 34); scene.add(kupa);
add(new THREE.LatheGeometry([[0, 0], [4, 0], [4.25, .3], [4.25, 10], [3.95, 10], [3.95, .8], [0, .8]].map(([a, b]) => new THREE.Vector2(a, b)), 64), M({ color: 0xe9e3d6, roughness: .25 }), 0, 0, 0, kupa);
for (const y of [2.2, 4.2, 6.2, 8.2]) add(new THREE.TorusGeometry(4.27, .32, 8, 64), M({ color: 0x1d2a44, roughness: .3 }), 0, y, 0, kupa).rotation.x = Math.PI / 2;
add(new THREE.TorusGeometry(2.6, .55, 12, 32, Math.PI * 1.1), M({ color: 0xe9e3d6, roughness: .25 }), 4.3, 5.2, 0, kupa).rotation.z = -Math.PI * .55;
add(new THREE.CylinderGeometry(3.9, 3.9, .1, 40), M({ color: 0x1a0d06, roughness: .1 }), 0, 8.6, 0, kupa);
// tornavida, kağıtlar, kablo, yeni kutu
const tv = new THREE.Group(); tv.position.set(-14, .9, 42); tv.rotation.y = .5; scene.add(tv);
add(new THREE.CylinderGeometry(.9, .9, 9, 6), M({ color: 0xc23a1c, roughness: .35 }), 0, 0, 0, tv).rotation.z = Math.PI / 2;
add(new THREE.CylinderGeometry(.22, .22, 10, 12), M({ color: 0xc9ced4, roughness: .2, metalness: 1 }), 9.5, 0, 0, tv).rotation.z = Math.PI / 2;
const kagit = doku(tuval(512, 700, (x, w, h) => { x.fillStyle = '#e8e1d0'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(60,60,90,.35)'; x.lineWidth = 2;
  for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo(40, 60 + i * 24); x.lineTo(40 + R(150, 430), 60 + i * 24); x.stroke(); } }));
for (const [x, z, r] of [[-38, 18, .3], [-33, 14, -.15]]) { const k = add(new THREE.PlaneGeometry(21, 29.7), M({ map: kagit, roughness: .9 }), x, .05 + (r > 0 ? .02 : 0), z); k.rotation.set(-Math.PI / 2, 0, r); }
const sarmal = []; for (let i = 0; i <= 200; i++) { const a = i / 200 * Math.PI * 7, r = 4 + i / 200 * 2.5; sarmal.push(new THREE.Vector3(36 + Math.cos(a) * r, .5 + (i % 50 === 0 ? .2 : 0), 38 + Math.sin(a) * r)); }
add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sarmal), 400, .4, 8), kabloM, 0, 0, 0);
const kutu = add(box(34, 6, 28), [M({ color: 0x0a0d14, roughness: .4 }), M({ color: 0x0a0d14, roughness: .4 }), new THREE.MeshPhysicalMaterial({ map: kutuUst, roughness: .35, clearcoat: .7, clearcoatRoughness: .2 }), M({ color: 0x0a0d14 }), M({ color: 0x0d1220, roughness: .4 }), M({ color: 0x0d1220 })], -56, 3, 6);
kutu.rotation.y = .18;


// monitör: masanın arkasında, soğuk ışık (Sahne 3'te ışığı şehir kapılarından içeri vurur)
RectAreaLightUniformsLib.init();
const monitorEkran = tuval(1024, 576, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1c3550'); g.addColorStop(1, '#0d1a2a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(180,215,255,.55)'; for (let i = 0; i < 14; i++) x.fillRect(60, 60 + i * 32, 200 + R(0, 500), 10);
  x.fillStyle = 'rgba(120,200,255,.35)'; x.fillRect(640, 80, 320, 200); x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(0, h - 28, w, 28); });
const monitor = new THREE.Group(); monitor.position.set(-44, 0, -34); monitor.rotation.y = .32; scene.add(monitor);
add(box(56, 33, 2.2), M({ color: 0x0b0c0f, roughness: .5, metalness: .4 }), 0, 26, 0, monitor);
add(new THREE.PlaneGeometry(53, 30), new THREE.MeshBasicMaterial({ map: doku(monitorEkran), color: new THREE.Color(1.6, 1.6, 1.6) }), 0, 26, 1.15, monitor).castShadow = false;
add(box(5, 10, 3), M({ color: 0x15161a, roughness: .4, metalness: .7 }), 0, 5, -2, monitor); add(box(20, 1, 14), M({ color: 0x15161a, roughness: .4, metalness: .7 }), 0, .5, -1, monitor);
const monitorIsik = new THREE.RectAreaLight(0x9cc4ff, 6, 53, 30); monitorIsik.position.set(0, 26, 1.5); monitorIsik.lookAt(0, 26, 10); monitor.add(monitorIsik);

// ---------- ışıklar ----------
const lambaIsik = new THREE.SpotLight(0xffcf8a, 16, 0, .55, .7, 0); lambaIsik.position.copy(ampul.position).addScaledVector(lyon, 2.2);
lambaIsik.target.position.set(-4, 2, 6); lambaIsik.castShadow = true; lambaIsik.shadow.mapSize.set(4096, 4096); lambaIsik.shadow.camera.near = 5; lambaIsik.shadow.camera.far = 160; lambaIsik.shadow.bias = -0.0002;
scene.add(lambaIsik, lambaIsik.target);
const ayIsik = new THREE.DirectionalLight(0x9db6ff, .35); ayIsik.position.set(40, 80, -90); ayIsik.target.position.set(0, YB, 0);
ayIsik.castShadow = true; ayIsik.shadow.mapSize.set(4096, 4096); Object.assign(ayIsik.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 250 }); ayIsik.shadow.bias = -0.0003; ayIsik.shadow.normalBias = .01;
scene.add(ayIsik, ayIsik.target);
const gok = new THREE.HemisphereLight(0x1b2440, 0x2a1a10, .25); scene.add(gok);

// ---------- parçacıklar ----------
const nokta = yumusakNokta();
const T_DONGU = (v) => ((v % 1) + 1) % 1;
function toz(n, kutuMin, kutuMax, boy, renk) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), baz = [];
  for (let i = 0; i < n; i++) baz.push([R(kutuMin[0], kutuMax[0]), R(kutuMin[1], kutuMax[1]), R(kutuMin[2], kutuMax[2]), R(0, 6), R(.2, .6)]);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.PointsMaterial({ size: boy, map: nokta, color: renk, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .6 });
  const o = new THREE.Points(g, m); o.frustumCulled = false; scene.add(o);
  const konum = (t, olcek, x, y, z, f, a, k) => [x + Math.sin(t * a + f) * olcek, y + Math.sin(t * a * .7 + f * 2) * olcek * .6 - (T_DONGU(t * .05 * a)) * olcek, z + Math.cos(t * a * .8 + f) * olcek].map((v) => v * k);
  o.userData.guncelle = (t, olcek, T = 0) => { const w = T ? t / T : 0;   // T verilirse: p(t)·(1−w) + p(t−T)·w → son kare = ilk kare
    for (let i = 0; i < n; i++) { const [x, y, z, f, a] = baz[i], q = konum(t, olcek, x, y, z, f, a, 1 - w);
      if (w) { const r = konum(t - T, olcek, x, y, z, f, a, w); q[0] += r[0]; q[1] += r[1]; q[2] += r[2]; }
      p[i * 3] = q[0]; p[i * 3 + 1] = q[1]; p[i * 3 + 2] = q[2]; }
    g.attributes.position.needsUpdate = true; };
  return o;
}
const masaTozu = toz(420, [-25, 6, -12], [15, 40, 25], .14, 0xffe2b0); masaTozu.material.opacity = .35;
const sehirTozu = toz(1200, [-12.6, YB + .004, .3], [-8.5, YB + .35, 1.6], .0035, 0xffd9a0);

// kuryeler
const kuryeYol = yollar.filter((y) => Math.hypot(y.x2 - y.x1, y.z2 - y.z1) > 1.2 && y.x1 < 4 && y.z1 < 6);
const kuryeler = []; for (let i = 0; i < 160; i++) kuryeler.push({ y: kuryeYol[Math.floor(rnd() * kuryeYol.length)], hiz: R(.25, .7), faz: rnd(), amber: rnd() < .35 });
const kurM = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2) });
const kurIm = [new THREE.InstancedMesh(new THREE.SphereGeometry(.0035, 10, 8), kurM(0x5fe6ff), 160), new THREE.InstancedMesh(new THREE.SphereGeometry(.0035, 10, 8), kurM(0xffb050), 160)];
kurIm.forEach((m) => { m.frustumCulled = false; kart.add(m); });

// ---------- Spark (kaba taslak) ----------
const spark = new THREE.Group(); kart.add(spark); const SO = .12; spark.scale.setScalar(SO);   // Spark ≈ 1,5 kat
const govde = add(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshPhysicalMaterial({ color: 0x3fd9f5, emissive: 0x1290b0, emissiveIntensity: 1.1, roughness: .28, clearcoat: 1, clearcoatRoughness: .15 }), 0, 0, 0, spark);
govde.scale.set(.07, .085, .07);
const goz = [];
for (const sx of [-1, 1]) {
  const g = new THREE.Group(); g.position.set(sx * .029, .028, .055); spark.add(g);
  add(new THREE.SphereGeometry(.024, 24, 16), M({ color: 0xffffff, roughness: .15 }), 0, 0, 0, g);
  add(new THREE.SphereGeometry(.013, 16, 12), M({ color: 0x050507, roughness: .1 }), 0, .001, .017, g);
  add(new THREE.SphereGeometry(.004, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), .005, .008, .027, g);
  goz.push(g);
}
const boncuk = add(new THREE.SphereGeometry(.03, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8ff4ff).multiplyScalar(6) }), 0, .06, -.06, spark);
const boncukIsik = new THREE.PointLight(0x6fe8ff, 0, .11, 2); boncukIsik.position.set(0, .06, -.06); spark.add(boncukIsik);
const bacak = [-1, 1].map((sx) => add(new THREE.CapsuleGeometry(.011, .03, 4, 8), M({ color: 0x2bb8d8, roughness: .4 }), sx * .026, -.085, 0, spark));
spark.visible = false;

// ---------- kamera rotası (kesintisiz: masa → kuşbakışı harita → sokak seviyesi) ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const P0 = V(-62, 88, 92), P1 = V(-34, 46, 40), H0 = V(-8, 2, 8), H1 = V(-5, 2.5, 0);
const PT = V(-11.5, 21, 3), HT = V(-8.5, YB, -1.2);
const inis = new THREE.CatmullRomCurve3([P1, V(-21, 33, 17), PT], false, 'centripetal');
const C0 = V(-12.42, YB + .03, .8), C1 = V(-12.02, YB + .036, .79), HC = V(-8, YB + .09, .8);
const TG = (MOD === 'karakter' || MOD === 'shorts') ? -30 : MOD === 's00' ? 999 : MOD === 's01' ? 8.5 : MOD === 's02' ? -30 : MOD === 's03' ? -30 : MOD === 's04' ? -30 : MOD === 's05' ? -30 : MOD === 's06' ? -30 : MOD === 's07' ? -30 : MOD === 's08' ? -30 : MOD === 'bolum' ? 33.5 : 12.6, SURE = 18.5; // güç gelir · toplam süre

function kameraKur(t, kp, kh) {
  if (MOD === 'bolum') { const b = bolumBul(t); return b.kamera(t - b.bas, kp, kh); }
  if (MOD === 'shorts') return SH.kamera(t, kp, kh);
  if (MOD === 'karakter') return karakterKamera(t, kp, kh);
  if (MOD === 's00') return s00Kamera(t, kp, kh);
  if (MOD === 's01') return s01Kamera(t, kp, kh);
  if (MOD === 's02') return s02Kamera(t, kp, kh);
  if (MOD === 's03') return s03Kamera(t, kp, kh);
  if (MOD === 's04') return s04Kamera(t, kp, kh);
  if (MOD === 's05') return s05Kamera(t, kp, kh);
  if (MOD === 's06') return s06Kamera(t, kp, kh);
  if (MOD === 's07') return s07Kamera(t, kp, kh);
  if (MOD === 's08') return s08Kamera(t, kp, kh);
  if (t < 4) { const k = yumusak(aral(t, 0, 4)); kp.lerpVectors(P0, P1, k); kh.lerpVectors(H0, H1, k); }
  else if (t < 8.5) { const k = yumusak(aral(t, 4, 8.5)); kp.copy(inis.getPoint(k)); kh.lerpVectors(H1, HT, k); }
  else if (t < 12.2) {
    const k = yumusak(aral(t, 8.5, 12.2)), hTop = PT.y - YB, hEnd = C0.y - YB;
    const ky = yumusak(Math.min(1, k * 2.6)); kp.set(lerp(PT.x, C0.x, ky), YB + hTop * Math.pow(hEnd / hTop, k), lerp(PT.z, C0.z, ky));   // yükseklik üstel iner
    kh.lerpVectors(HT, HC, yumusak(aral(k, .2, 1)));                                          // bakış yerden ufka döner
  } else { const k = yumusak(aral(t, 12.2, SURE)); kp.lerpVectors(C0, C1, k); kh.copy(HC);
    kp.y += Math.sin(t * 1.3) * .0012; kp.z += Math.sin(t * .9) * .0015; }
}

// ---------- KARAKTER TESTİ MODU (?mod=karakter): Bekçi kulübesi önü, Sahne 2 provası ----------
const KR = { sp: sparkYap(), bk: bekciYap() };
KR.sp.kok.scale.setScalar(SAKIN); KR.bk.kok.scale.setScalar(SAKIN);
KR.sp.isik.intensity = .0004; KR.sp.isik.distance = .05; KR.bk.isik.intensity = .0003; KR.bk.isik.distance = .05;
const KUL = window.__kulube.position;                                  // kulübe (kart-yerel)
const C47P = new THREE.Vector2(kaps[C47][0], kaps[C47][1]);
const BK_POZ = new THREE.Vector3(C47P.x + .485 * .432, 0, C47P.y + .875 * .432);   // kulenin dibi, kulübenin sağı
const SP_POZ = new THREE.Vector3(-8.105, 0, .465);
const BK_YON = Math.atan2(C47P.x - BK_POZ.x, C47P.y - BK_POZ.z), SP_YON = Math.atan2(BK_POZ.x - SP_POZ.x, BK_POZ.z - SP_POZ.z);
KR.bk.kok.position.copy(BK_POZ); KR.sp.kok.position.copy(SP_POZ);
const krIsik = [new THREE.PointLight(0xffb36a, .05, .6, 2), new THREE.PointLight(0x9fc8ff, .04, .8, 2), new THREE.PointLight(0xffd2a0, .018, .3, 2)];
krIsik[0].position.set(KUL.x + .022, .034, KUL.z + .106); krIsik[1].position.set(-8.0, .06, .75); krIsik[2].position.set(-8.16, .045, .52); krIsik[2].intensity = .03;
{ const kl = new THREE.PointLight(0xffc48a, .028, .22, 2); kl.position.set(-8.235, .028, .405); krIsik.push(kl); }   // kule lambası: Bekçi'nin yüzü okunsun
if (MOD === 'karakter') { kart.add(KR.sp.kok, KR.bk.kok, ...krIsik); }
const KT = V(-8.142, .011, .45);                                     // kamera hedefi: iki karakterin ortası
function karakterKamera(t, kp, kh) {
  const k = yumusak(aral(t, 0, 8));
  kp.set(KT.x + lerp(.012, .006, k), YB + KT.y + lerp(.007, .006, k), KT.z + lerp(.1, .08, k));
  kh.set(KT.x, YB + KT.y, KT.z);
}
function karakterGuncelle(t) {
  const { sp, bk } = KR, adim = (a, b) => yumusak(aral(t, a, b));
  // BEKÇİ: kuleyi cilalar · 3,0–5,4 arası Spark'a döner ve gülümser · göz kırpar
  const donus = adim(2.9, 3.5) * (1 - adim(5.2, 5.9));
  durus(bk, t, { egil: .1 + .05 * Math.sin(t * 2.2), don: BK_YON + donus * (Math.atan2(SP_POZ.x - BK_POZ.x, SP_POZ.z - BK_POZ.z) - BK_YON), nefesHiz: .9 });
  bk.kok.position.y = .023 * SAKIN + .0045;
  const cila = (1 - donus) * t * 5.5;
  bk.kol[1].rotation.set(-1.2 + Math.sin(cila) * .25, 0, -.35 + Math.cos(cila) * .25);
  bk.kol[0].rotation.set(-.3 + donus * .2, 0, .15);
  ifadeUygula(bk, { bak: [lerp(0, .3, donus), lerp(.25, .1, donus)], kapak: Math.min(1, .45 - donus * .15 + kirp(t, [1.3, 4.1, 6.8])), agiz: donus * .9, kas: [donus * .6, donus * .6] });
  // SPARK: bakınır → ayağını vurur → Bekçi'ye bakar → göz devirir → kameraya sırıtır → hoplar
  const bakis = [[0, [.6, .1]], [.7, [-.5, .2]], [1.4, [.4, -.1]], [2.0, [.0, -.4]], [3.2, [-.8, 0]], [4.0, [-.1, 1]], [4.9, [-.6, .2]], [5.3, [0, .05]]];
  let bk2 = bakis[0][1]; for (const [a, b] of bakis) if (t >= a) bk2 = b;
  const kameraya = adim(5.1, 5.6), bekciye = adim(3.0, 3.4) * (1 - kameraya);
  const hop = t > 6.5 && t < 7.1 ? Math.sin((t - 6.5) / .6 * Math.PI) * .25 : 0;
  durus(sp, t, { egil: -.05 + .04 * Math.sin(t * 3), don: SP_YON * bekciye + lerp(.9, .6, kameraya) * (1 - bekciye) + (1 - bekciye - kameraya) * Math.sin(t * .9) * .3, zipla: (.01 + hop + Math.abs(Math.sin(t * 4)) * .015) * SAKIN + .0045, nefesHiz: 2 });
  const vur = t > 1.9 && t < 3.0 ? Math.max(0, Math.sin((t - 1.9) * 14)) * .5 : 0;     // sabırsız ayak vuruşu
  sp.bacak[1].rotation.x = -vur; sp.bacak[0].rotation.x = hop * 1.2; sp.bacak[1].rotation.x -= hop * 1.2;
  sp.kol[0].rotation.set(0, 0, -.25 - hop * 1.5); sp.kol[1].rotation.set(0, 0, .25 + hop * 1.5 + (t > 2 && t < 3 ? .5 : 0));
  const devir = adim(3.95, 4.15) * (1 - adim(4.7, 4.95));
  ifadeUygula(sp, { bak: bk2, kapak: Math.min(1, .12 + devir * .45 + kirp(t, [.9, 2.6, 5.0, 7.4])), kapakEgim: -devir * .2,
    kas: [devir * .7 + kameraya * .5, -devir * .2 + kameraya * .9], agiz: lerp(lerp(.15, -.35, devir), .95, kameraya) });
  sp.percem.scale.setScalar(1 + .06 * Math.sin(t * 23) * Math.sin(t * 7));
}

// ---------- SAHNE 0 · MASA (0:00–0:25) — ?mod=s00 ----------
// El yeni kutudan kalkar (döngü dikişi) → kamera masada süzülür (kağıt, kupa, tornavida) → kasanın üstüne yükselir → kartın kuşbakışı haritasına iner (Sahne 1 buradan devam eder).
const EL = elYap(); elPoz(EL, .3, .4);
const KUTU_UST = new THREE.Vector3(-56, 6, 6);
if (MOD === 's00') scene.add(EL.kok);
const S00 = [   // [zaman, kamera konumu, bakış]
  [0, V(-84, 19, 22), V(-55, 7, 7)], [3, V(-74, 18, 40), V(-50, 5, 12)], [7.5, V(-36, 14, 54), V(-30, 6, 32)],
  [11.5, V(-18, 12, 58), V(-13, 2, 41)], [15.5, V(4, 24, 62), V(0, 6, 14)], [19.5, V(-15, 38, 34), V(-6, 2, 4)],
  [22.5, V(-12.2, 27, 8), V(-8.2, YB, -.4)], [25, PT.clone(), HT.clone()]];
const s00Poz = new THREE.CatmullRomCurve3(S00.map((k) => k[1]), false, 'centripetal'), s00Bak = new THREE.CatmullRomCurve3(S00.map((k) => k[2]), false, 'centripetal');
function zamanaU(t) { const n = S00.length - 1; if (t >= S00[n][0]) return 1; let i = 0; while (t > S00[i + 1][0]) i++;
  const f = (t - S00[i][0]) / (S00[i + 1][0] - S00[i][0]); return (i + (i === 0 || i === n - 1 ? yumusak(f) : f)) / n; }
function s00Kamera(t, kp, kh) { const u = zamanaU(Math.max(0, t)); kp.copy(s00Poz.getPoint(u)); kh.copy(s00Bak.getPoint(u)); }
function s00Guncelle(t) {
  // el: 0,4 sn'de parmaklar gevşer, 0,6–2,4 arası kutudan kalkıp kadrajdan çıkar
  const k = yumusak(aral(t, .6, 2.4)), ilk = yumusak(aral(t, 0, .6));
  EL.kok.position.set(KUTU_UST.x + 2 + k * 6, KUTU_UST.y + 1.35 + k * 14 + k * k * 10, KUTU_UST.z + 2 + k * 30);
  EL.kok.rotation.set(-.08 - k * .5, .18 + .25 * k, -.12 + .1 * k);
  elPoz(EL, .3 - .12 * ilk + .25 * k, .4 - .2 * k);
  EL.kok.visible = t < 3.2;
}

// ---------- MEKÂN: Çan kulesi (POST buzzer'ı) — Bakır Cadde'nin ucunda, kuzeyde ----------
const CAN = new THREE.Vector3(-6.3, 0, 2.0);
const canG = new THREE.Group(); canG.position.copy(CAN); kart.add(canG);
add(new THREE.CylinderGeometry(.6, .6, .95, 48), M({ color: 0x111215, roughness: .55, metalness: .2 }), 0, .475, 0, canG);
add(new THREE.CylinderGeometry(.18, .18, .02, 24), M({ color: 0x030303, roughness: .9 }), 0, .955, 0, canG);
const canTepe = add(new THREE.TorusGeometry(.55, .02, 8, 64), new THREE.MeshBasicMaterial({ color: 0x000000 }), 0, .96, 0, canG); canTepe.rotation.x = -Math.PI / 2; canTepe.castShadow = false;
const canDalga = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffd89a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.y = .96; canG.add(m); return m; });
function canCal(t, t0) {   // t0: çanın çaldığı an. Tepe parlar, üç halka yayılır
  const p = Math.max(0, 1 - Math.abs(t - t0 - .15) / .5); canTepe.material.color.setRGB(3 * p, 2.3 * p, 1.2 * p);
  canDalga.forEach((m, i) => { const u = (t - t0 - i * .18) / 1.6; const on = u > 0 && u < 1;
    m.visible = on; if (on) { m.scale.setScalar(.6 + u * 5); m.material.opacity = (1 - u) * .8; m.position.y = .96 - u * .5; } });
}
ay.material.emissive = new THREE.Color(0x8fa0b8); ay.material.emissiveIntensity = .35;   // Ay: şehir uyurken tek ışık

// ---------- kurye kalabalığı (Spark'ın akrabaları: soluk renkli, aynı aile) ----------
const KURYE_N = 46;
const rimliMat = () => { const m = M({ roughness: .45, emissive: 0x2c4254, emissiveIntensity: .9 }); m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, .85, .6) * 1.2 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);'); }; return m; };
const kuryeGovde = new THREE.LatheGeometry(Array.from({ length: 21 }, (_, i) => { const u = i / 20; return new THREE.Vector2(Math.max(.0001, .31 * Math.pow(Math.sin(Math.PI * Math.min(.999, u)), .7) * (1 - .12 * u)), .12 + u * .7); }), 32);
const kgIm = new THREE.InstancedMesh(kuryeGovde, rimliMat(), KURYE_N);
const kgGoz = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), M({ color: 0xf4f6f8, roughness: .25 }), KURYE_N * 2);
const kgBebek = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), M({ color: 0x08090b, roughness: .2 }), KURYE_N * 2);
const kgBoncuk = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd28a).multiplyScalar(2.2) }), KURYE_N);
const kgBacak = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.045, .06, 4, 8), M({ color: 0x1b2440, roughness: .6 }), KURYE_N * 2);
[kgIm, kgGoz, kgBebek, kgBoncuk, kgBacak].forEach((m) => { m.frustumCulled = false; m.castShadow = m !== kgBoncuk; });
const KG_RENK = [0x6f8a94, 0xa68a5e, 0x8a7fa0, 0x7d9470, 0x9a6f6a, 0x5f7f8f].map((c) => new THREE.Color(c));
const kuryeVeri = [];
for (let i = 0; i < KURYE_N; i++) {
  const yolda = rnd() < .35, yon = rnd() < .5 ? 1 : -1;
  kuryeVeri.push({ x0: R(-12.3, -9.1), z: yolda ? R(.75, .85) : (rnd() < .5 ? .7 + R(-.012, .012) : .9 + R(-.012, .012)) + (yolda ? 0 : 0),
    yon, hiz: yolda ? R(.05, .09) : R(.012, .022), cik: R(0, 5), olcek: SAKIN * R(.82, 1.02), faz: R(0, 6) });
  kgIm.setColorAt(i, KG_RENK[i % KG_RENK.length]);
}
kgIm.instanceColor.needsUpdate = true;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _ana = new THREE.Matrix4(), _parca = new THREE.Matrix4();
function parca(im, i, ana, x, y, z, sx, sy, sz, rx = 0) { _parca.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, 0, 0)), _s.set(sx, sy, sz)); _m.multiplyMatrices(ana, _parca); im.setMatrixAt(i, _m); }
function kuryeGuncelle(t, cikis) {   // cikis: kuryelerin kapılardan çıkmaya başladığı an
  kuryeVeri.forEach((k, i) => {
    const yas = t - cikis - k.cik, g = yumusak(Math.min(1, Math.max(0, yas / .35)));
    const yol = Math.max(0, yas) * k.hiz, x = k.x0 + k.yon * yol, faz = yol / (k.olcek * .9) * Math.PI + k.faz;
    const zip = Math.abs(Math.cos(faz)) * .07 * k.olcek;
    _ana.compose(_v.set(x, .0045 * 0 + zip, k.z), _q.setFromEuler(_e.set(0, k.yon * Math.PI / 2, 0)), _s.setScalar(k.olcek * g));
    parca(kgIm, i, _ana, 0, 0, 0, 1, 1, 1, .15);
    for (const sx of [-1, 1]) { const j = i * 2 + (sx > 0 ? 1 : 0);
      parca(kgGoz, j, _ana, sx * .11, .57, .21, .085, .1, .06); parca(kgBebek, j, _ana, sx * .11, .57, .262, .042, .05, .02);
      parca(kgBacak, j, _ana, sx * .1, .07, 0, 1, 1, 1, Math.sin(faz) * sx * .9); }
    parca(kgBoncuk, i, _ana, 0, .45, -.31, .075, .075, .075);
  });
  [kgIm, kgGoz, kgBebek, kgBoncuk, kgBacak].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
}

// ---------- SAHNE 1 · ŞEHİR UYANIYOR (0:25–1:15, 50 sn) — ?mod=s01 ----------
const S1 = { guc: 8.5, can: 11.0, cikis: 12.5, kosBas: 20, kosSon: 34 };
if (MOD === 's01') { kart.add(kgIm, kgGoz, kgBebek, kgBoncuk, kgBacak, KR.sp.kok); }
const S1_C0 = V(-12.42, YB + .03, .8), S1_C1 = V(-12.2, YB + .032, .8);
const spX = (t) => lerp(-12.9, -6.6, (aral(t, S1.kosBas, S1.kosSon)));
const spZ = (t) => .8 + .045 * Math.sin((t - S1.kosBas) * 1.7) * yumusak(aral(t, S1.kosBas + .5, S1.kosBas + 2));
function s01Kamera(t, kp, kh) {
  if (t < 6) {   // kuşbakışından caddeye üstel iniş (Sahne 0'ın son karesinden)
    const k = yumusak(aral(t, 0, 6)), hTop = PT.y - YB, hEnd = S1_C0.y - YB, ky = yumusak(Math.min(1, k * 2.6));
    kp.set(lerp(PT.x, S1_C0.x, ky), YB + hTop * Math.pow(hEnd / hTop, k), lerp(PT.z, S1_C0.z, ky)); kh.lerpVectors(HT, V(-8, YB + .09, .8), yumusak(aral(k, .2, 1))); return;
  }
  const sokak = new THREE.Vector3().lerpVectors(S1_C0, S1_C1, yumusak(aral(t, 6, S1.kosBas))), sokakH = V(-8, YB + .09, .8);
  const tk = (u) => { const x = spX(u); return V(x - .13, YB + .028, spZ(u) * .4 + .8 * .6); };   // takip: Spark'ın arkasında
  const takip = yumusak(aral(t, S1.kosBas + 1.2, S1.kosBas + 3)), birak = yumusak(aral(t, S1.kosSon - 4, S1.kosSon - 1));
  const takipP = tk(Math.min(t, S1.kosSon - 2.5)), takipH = V(spX(Math.min(t, S1.kosSon - 2.5)) + .35, YB + .015, .8);
  kp.lerpVectors(sokak, takipP, takip); kh.lerpVectors(sokakH, takipH, takip);
  if (birak > 0) { kh.lerp(V(spX(t), YB + .015, spZ(t)), birak); }
  const vy = yumusak(aral(t, 39, 44)), vxz = yumusak(aral(t, 41.5, 50));   // geniş plan: önce dikey yükselir, sonra geri çekilir
  if (vy > 0) { kp.y = lerp(kp.y, YB + 3.4, vy); kp.x = lerp(kp.x, -13.2, vxz); kp.z = lerp(kp.z, 4.8, vxz); kh.lerp(V(-5.5, YB + .2, -.8), vy); }
}
function s01Guncelle(t) {
  canCal(t, S1.can); kuryeGuncelle(t, S1.cikis);
  const sp = KR.sp, kosuyor = t > S1.kosBas - .3;
  sp.kok.visible = kosuyor;
  if (kosuyor) {
    const x = spX(t), z = spZ(t), faz = (x + 12.9) / (SAKIN * 1.1) * Math.PI;
    const zip = kos(sp, faz, 1);
    sp.kok.position.set(x, .0002 + zip * SAKIN, z);
    sp.kok.rotation.y = Math.PI / 2 + Math.cos((t - S1.kosBas) * 1.7) * .25;
    ifadeUygula(sp, { bak: [0, .1], kapak: .1 + kirp(t, [22.4, 27.1, 31.5]), kas: [.3, .5], agiz: .8 });
    sp.percem.scale.setScalar(1 + .08 * Math.sin(t * 29));
  }
}

// ---------- C47: şişlik, örtü, ip (Sahne 2'den itibaren) ----------
const C47X = kaps[C47][0], C47Z = kaps[C47][1];
const siskin = add(new THREE.SphereGeometry(.4, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), M({ map: kapakUst, roughness: .6, metalness: .6, color: 0xc9c2b0 }), C47X, 1.0, C47Z, kart);
siskin.scale.set(1, .001, 1); siskin.rotation.y = 2.2;
const ortu = new THREE.Group(); kart.add(ortu); ortu.position.set(C47X, 0, C47Z);
const kumas = new THREE.MeshStandardMaterial({ color: 0xd9ccb0, roughness: .95, side: THREE.DoubleSide, normalMap: normalHaritasi(tuval(256, 256, (x, w, h) => { x.fillStyle = '#888'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(${rnd() < .5 ? 0 : 255},${rnd() < .5 ? 0 : 255},128,.25)`; x.lineWidth = R(2, 8); x.beginPath(); x.moveTo(R(0, w), 0); x.bezierCurveTo(R(0, w), h / 3, R(0, w), h * .66, R(0, w), h); x.stroke(); } }), 3, 1, [4, 1]) });
const ortuKapak = add(new THREE.SphereGeometry(.43, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2), kumas, 0, 0, 0, ortu); ortuKapak.scale.set(1, .28, 1);
const ortuEtek = add(new THREE.CylinderGeometry(.43, .45, .16, 48, 4, true), kumas, 0, -.08, 0, ortu);
ortu.visible = false;
const ip = add(new THREE.CylinderGeometry(.0012, .0012, 1, 6), M({ color: 0x6a5a40, roughness: .9 }), 0, 0, 0, kart); ip.visible = false;
function ipKur(a, b) { const d = new THREE.Vector3().subVectors(b, a); ip.position.copy(a).addScaledVector(d, .5); ip.scale.set(1, d.length(), 1); ip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }
function ortuKur(u) {   // u: 0 dipte toplu … 1 tepeyi örtmüş
  ortu.visible = u > 0; const y = lerp(.06, 1.0, yumusak(u));
  ortu.position.y = y; ortuEtek.scale.y = lerp(.4, 1, u); ortuKapak.scale.y = lerp(.06, .28, yumusak(aral(u, .85, 1)));
}

// ---------- SAHNE 2 · BEKÇİ (1:15–1:50, 36 sn) — ?mod=s02 ----------
if (MOD === 's02') { kart.add(KR.sp.kok, KR.bk.kok, ...krIsik); }
const BK_YOL = new THREE.Vector3(-8.12, 0, .64);                      // yol kenarı (bezi silkeler)
const S2_CEKIM = [   // [başla, bitir, kamera0, kamera1, bakış0, bakış1]  — çekimler arası kesme
  [0, 4, V(-8.09, .021, .4), V(-8.1, .02, .405), V(-8.2, .014, .43), V(-8.2, .014, .43)],          // yandan: cilalama
  [4, 10, V(-8.135, .018, .405), V(-8.14, .018, .408), V(-8.205, .017, .43), V(-8.2, .016, .43)],   // yakın: kulak kulede, okşama
  [10, 16.2, V(-7.98, .02, .6), V(-7.99, .02, .6), V(-8.55, .01, .74), V(-8.3, .01, .72)],          // yol kenarı, Spark geliyor
  [16.2, 18.1, V(-7.99, .018, .575), V(-7.995, .018, .578), V(-8.09, .012, .68), V(-8.088, .012, .68)],  // kıl payı
  [18.1, 20.2, V(-8.092, .017, .674), V(-8.094, .017, .672), V(-8.06, .013, .72), V(-8.06, .013, .72)],   // yakın plan: göz devirme
  [20.2, 21, V(-7.99, .018, .578), V(-7.99, .018, .578), V(-8.08, .012, .7), V(-8.08, .012, .7)],
  [21, 23, V(-7.99, .018, .578), V(-7.97, .019, .585), V(-8.06, .012, .72), V(-7.3, .012, .78)],      // Spark fırlar
  [23, 25.2, V(-8.04, .012, .58), V(-8.045, .011, .585), V(-8.115, .02, .64), V(-8.115, .021, .64)],  // Bekçi yukarı bakar
  [25.2, 27, V(-8.02, 1.2, .5), V(-8.06, 1.17, .46), V(-8.4, 1.0, .05), V(-8.4, 1.0, .05)],          // ara çekim: tepedeki şişlik
  [27, 36, V(-7.84, .06, .86), V(-7.86, .08, .85), V(-8.28, .35, .25), V(-8.32, .45, .2)]];
function s02Kamera(t, kp, kh) { kesintisizKamera(S2_CEKIM, t, kp, kh); }
const spYol = (t) => { if (t < 12) return null;
  if (t < 16.2) return V(lerp(-9.7, -8.12, aral(t, 12, 16.2)), 0, .77 - .07 * yumusak(aral(t, 15.6, 16.2)));
  if (t < 16.7) return V(lerp(-8.12, -8.06, yumusak(aral(t, 16.2, 16.7))), 0, lerp(.7, .72, aral(t, 16.2, 16.7)));
  if (t < 21) return V(-8.06, 0, .72);
  return V(lerp(-8.06, -6.6, aral(t, 21, 23.5) ** 1.6), 0, .77); };
function s02Guncelle(t) {
  const { sp, bk } = KR, a = (x, y) => yumusak(aral(t, x, y)); bk.kok.visible = true;
  siskin.scale.set(1, .06, 1);
  // ---- Bekçi ----
  const yolaCik = a(10, 11.8) * (1 - a(25.5, 27)), donus = a(16.0, 16.4);
  const bkP = new THREE.Vector3().lerpVectors(BK_POZ, BK_YOL, yolaCik);
  const yuru = (t > 10 && t < 11.8) || (t > 25.5 && t < 27) ? Math.sin(t * 16) : 0;
  let don = BK_YON;
  if (t > 10) don = lerp(BK_YON, 0.25, a(10, 11)) ;           // yola dönük
  if (t > 16) don = lerp(don, Math.PI / 2 + .4, donus);         // Spark'a döner
  if (t > 25.5) don = lerp(don, BK_YON, a(25.5, 26.3));
  const kulak = a(4, 4.8) * (1 - a(6.6, 7.2)), okşa = t > 7.4 && t < 9.2 ? Math.max(0, Math.sin((t - 7.4) / .9 * Math.PI * 2)) : 0;
  const kikir = t > 21.5 && t < 23.2 ? Math.abs(Math.sin(t * 22)) * .04 : 0, yukari = a(23.4, 24.4) * (1 - a(26.6, 27.4)), cek = t > 27.6 && t < 34 ? Math.sin((t - 27.6) * 5) : 0;
  durus(bk, t, { egil: .1 + kulak * .35 - yukari * .35 + Math.abs(cek) * .12, don, nefesHiz: .9 });
  bk.kok.position.set(bkP.x, .023 * SAKIN + .0045 + kikir * SAKIN, bkP.z); bk.govdeG.rotation.z = kulak * .35;
  bk.bacak[0].rotation.x = yuru * .5; bk.bacak[1].rotation.x = -yuru * .5;
  const cila = t < 4 || (t > 7.2 && t < 7.4) ? t * 5.5 : 0;
  bk.kol[1].rotation.set(t < 4 ? -1.2 + Math.sin(cila) * .25 : -1.0 - okşa * .5, 0, t < 4 ? -.35 + Math.cos(cila) * .25 : -.3);
  if (t > 12 && t < 15.5) bk.kol[1].rotation.set(-1.4 + Math.sin(t * 14) * .4, 0, -.2);        // bezi silkeler
  const uzan = a(16.15, 16.4) * (1 - a(17.4, 18));                                             // boncuğu tutar
  bk.kol[0].rotation.set(-.3 - uzan * 1.3, 0, .15 + uzan * .3);
  if (t > 27.4 && t < 34.2) { bk.kol[0].rotation.set(-2.2 + cek * .6, 0, .2); bk.kol[1].rotation.set(-2.0 - cek * .6, 0, -.2); }
  const gul = Math.max(a(17.6, 18.2) * (1 - a(23.6, 25.2)), kikir * 20);
  ifadeUygula(bk, { bak: [lerp(0, .5, donus) * (1 - yukari), .25 + yukari * .9], kapak: Math.min(1, .45 - yukari * .25 + kikir * 8 + kirp(t, [2.2, 8.8, 13.4, 20.2, 30.5])),
    agiz: Math.min(1, gul) * .9 - a(25.2, 26.5) * .35, kas: [yukari * .6 - a(25.2, 26.5) * .4, yukari * .6 - a(25.2, 26.5) * .4] });
  // ip ve örtü
  ortuKur(aral(t, 28, 33.6));
  ip.visible = t > 27.2 && t < 35;
  if (ip.visible) { const el = new THREE.Vector3(bkP.x, .03, bkP.z); const tepe = new THREE.Vector3(C47X + .3, 1.02, C47Z + .3); ipKur(el, tepe); }
  // ---- Spark ----
  const p = spYol(t); sp.kok.visible = !!p && t < 23.4;
  if (sp.kok.visible) {
    const kosuyor = t < 16.7 || t > 21, faz = t * 26;
    const zip = kosuyor ? kos(sp, faz, 1) : (kos(sp, 0, 0), 0);
    sp.kok.position.set(p.x, .0002 + zip * SAKIN, p.z);
    const kafa = t > 18.6 && t < 19.8 ? Math.sin((t - 18.6) * 16) * .35 : 0;   // baş sallama
    sp.kok.rotation.y = kosuyor ? Math.PI / 2 : lerp(Math.PI / 2, -Math.PI * .8, a(16.6, 17.2)) + kafa;
    const sas = a(16.25, 16.5) * (1 - a(17.8, 18.3)), devir = a(18.4, 18.6) * (1 - a(19.4, 19.7)), sirit = a(20.0, 20.4);
    ifadeUygula(sp, { bak: devir ? [-.1, 1] : [0, .05], kapak: Math.min(1, .1 - sas * .1 + devir * .45 + kirp(t, [14.0, 20.6])), kapakEgim: -devir * .2,
      kas: [sas * .9 + devir * .6, sas * .9 - devir * .2 + sirit * .5], agiz: kosuyor ? .7 : lerp(lerp(.1, -.1, sas), .9, sirit) });
    const salla = a(16.2, 16.4) * (1 - a(17.6, 18.2));                         // boncuk sallanır
    sp.boncuk.position.set(Math.sin(t * 40) * .05 * salla, .45 + Math.sin(t * 33) * .03 * salla, -.31);
    sp.percem.scale.setScalar(1 + .08 * Math.sin(t * 29));
  }
}

// ---------- MEKÂN: Şehir kapıları (arka G/Ç bloğunun doğu yüzü, x = −12,95) ----------
const KAPI_X = -12.95, PORTLAR = [[.25, -.6], [.25, .2], [.75, -.2], [.75, .6], [1.3, -.5], [1.3, .35], [1.9, 0]];   // [yükseklik, z]
const portMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9cc8ff) });
const portlar = PORTLAR.map(([y, z]) => { const p = add(box(.02, .22, .5), portMat, KAPI_X + .004, y, z, kart); p.castShadow = false;
  add(box(.03, .26, .56), M({ color: 0x8a8f96, metalness: .9, roughness: .35 }), KAPI_X + .002, y, z, kart); return p; });
const kapiIsik = new THREE.PointLight(0x9cc8ff, 0, 3, 2); kapiIsik.position.set(KAPI_X + .25, .9, .1); kart.add(kapiIsik);
// veri paketleri: portlardan çıkar, yay çizip düşer, kuryeler yakalar
const PAKET_N = 40, paketIm = new THREE.InstancedMesh(box(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xbfe4ff).multiplyScalar(2.4) }), PAKET_N);
paketIm.frustumCulled = false; kart.add(paketIm);
const VURUS = []; { let t = .6; for (let i = 0; i < PAKET_N; i++) { VURUS.push(t); t += [.42, .21, .21, .42, .63][i % 5]; } }   // klavye ritmi
const paketVeri = VURUS.map((t0, i) => { const [y, z] = PORTLAR[i % PORTLAR.length]; return { t0, y0: y, z0: z, x1: R(-12.85, -12.5), z1: R(-.5, 1.4) }; });
function paketGuncelle(t) {
  paketVeri.forEach((p, i) => { const u = (t - p.t0) / .9;
    if (u < 0 || u > 1) { yerlestir(paketIm, i, 0, -5, 0, 0, 0, 0, 0); return; }
    const x = lerp(KAPI_X + .02, p.x1, u), z = lerp(p.z0, p.z1, u), y = lerp(p.y0, .03, u) + Math.sin(u * Math.PI) * .25;
    yerlestir(paketIm, i, x, y, z, t * 3 + i, .008, .008, .008, t * 2); });
  paketIm.instanceMatrix.needsUpdate = true;
}
// ---------- MEKÂN: Ambarlar (RAM yuvası 1'in ucu, kuyruk alanı) ----------
const AMBAR = V(5.65, 0, 3.45);
const ambarLamba = new THREE.PointLight(0xffc27a, 0, 1.2, 2); ambarLamba.position.set(5.45, .08, 3.3); kart.add(ambarLamba);
add(box(.14, .09, .01), new THREE.MeshBasicMaterial({ map: doku(tuval(256, 160, (x, w, h) => { x.fillStyle = '#2b1a12'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e8c88a'; x.lineWidth = 6; x.strokeRect(6, 6, w - 12, h - 12);
  x.fillStyle = '#ffd9a0'; x.font = 'bold 44px serif'; x.textAlign = 'center'; x.fillText('GRANARY', w / 2, 70); x.font = '30px serif'; x.fillText('DIMM A1', w / 2, 118); })), color: new THREE.Color(1.6, 1.6, 1.6) }), 5.45, .11, 3.41, kart);
// ---------- reklam yansıması (yolda, cadde başında) ----------
const reklam = new THREE.Mesh(new THREE.PlaneGeometry(.62, .28), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.8, 1.8), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
  map: doku(tuval(512, 228, (x, w, h) => { x.fillStyle = '#cfefff'; x.font = 'bold 92px sans-serif'; x.textAlign = 'center'; x.fillText('NEXT GEN', w / 2, 110);
    x.fillStyle = '#38e0ff'; x.font = '44px sans-serif'; x.fillText('MOTHERBOARD', w / 2, 176); })) }));
reklam.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); reklam.position.set(-11.55, .0046, .8); reklam.renderOrder = 10; reklam.visible = false;   // kullanıcı kararı: reklam yazısı yok

// ---------- kalabalık: davranışı fonksiyonla verilen kuryeler (aynı örnekli modeller) ----------
function kalabalik(t, n, fn) {
  for (let i = 0; i < KURYE_N; i++) {
    const d = i < n ? fn(i, t) : null;
    if (!d) { _ana.makeScale(0, 0, 0); } else { _ana.compose(_v.set(d.x, d.y || 0, d.z), _q.setFromEuler(_e.set(d.egil || 0, d.yon, 0)), _s.setScalar(SAKIN * (d.olcek || .92))); }
    const faz = d ? d.faz || 0 : 0;
    parca(kgIm, i, _ana, 0, 0, 0, 1, 1, 1, .15);
    for (const sx of [-1, 1]) { const j = i * 2 + (sx > 0 ? 1 : 0);
      parca(kgGoz, j, _ana, sx * .11, .57, .21, .085, .1, .06); parca(kgBebek, j, _ana, sx * .11, .57 + (d && d.bakYukari ? .03 : 0), .262, .042, .05, .02);
      parca(kgBacak, j, _ana, sx * .1, .07, 0, 1, 1, 1, Math.sin(faz) * sx * .9); }
    parca(kgBoncuk, i, _ana, 0, .45, -.31, .075, .075, .075);
  }
  [kgIm, kgGoz, kgBebek, kgBoncuk, kgBacak].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
}
const hop = (t, t0, h = .5) => { const u = (t - t0) / .35; return u > 0 && u < 1 ? Math.sin(u * Math.PI) * h * SAKIN : 0; };

// ---------- SAHNE 3 · SİSTEMDE BİR GÜN (1:50–2:40, 50 sn) — ?mod=s03 ----------
if (MOD === 's03') { kart.add(kgIm, kgGoz, kgBebek, kgBoncuk, kgBacak, KR.sp.kok, KR.bk.kok, ...krIsik); KR.bk.kok.visible = false; }
const S3_CEKIM = [
  [0, 9, V(-12.55, .05, .82), V(-12.6, .045, .78), V(-12.92, .3, .3), V(-12.92, .26, .35)],           // a: kapılar, paket yağmuru
  [9, 19, V(-10.32, .02, .9), V(-10.28, .02, .9), V(-11.4, .012, .76), V(-10.25, .012, .74)],          // b: rekor koşusu
  [19, 30, V(5.86, .02, 3.86), V(5.858, .02, 3.84), V(5.66, .013, 3.72), V(5.66, .013, 3.7)],         // c: ambar kuyruğu
  [30, 40, V(-8.24, .022, .82), V(-8.255, .021, .8), V(-8.35, .016, .67), V(-8.36, .03, .6)],                 // d: gece nöbeti              // d: reklam yansıması
  [40, 43.5, V(-7.8, 1.5, .62), V(-7.84, 1.47, .58), V(-8.4, 1.03, .05), V(-8.4, 1.03, .05)],          // e1: örtü
  [43.5, 46.5, V(-8.0, .02, .6), V(-8.02, .02, .6), V(-8.4, .012, .76), V(-7.8, .012, .78)],           // e2: Spark C47 önünden geçer
  [46.5, 50, V(-7.82, 1.55, .6), V(-7.86, 1.52, .56), V(-8.4, 1.07, .05), V(-8.4, 1.07, .05)]];        // e3: örtü daha kabarık        // e3: örtü daha kabarık
function s03Kamera(t, kp, kh) { kesintisizKamera(S3_CEKIM, t, kp, kh); }
const KUYRUK = Array.from({ length: 12 }, (_, i) => V(5.65 + Math.sin(i * 1.3) * .006, 0, 3.47 + i * .045));
function s03Guncelle(t) {
  const sp = KR.sp, a = (x, y) => yumusak(aral(t, x, y));
  paketGuncelle(t);
  const titre = .6 + .4 * Math.sin(t * 13) * Math.sin(t * 5.3);
  portMat.color.setRGB(.6 * titre + .4, .78 * titre + .4, titre + .5); kapiIsik.intensity = t < 9 || (t > 30 && t < 40) ? .25 * titre : 0;
  ambarLamba.intensity = t > 19 && t < 30 ? .12 : 0;
  reklam.material.opacity = t > 30 && t < 40 ? (.35 + .35 * titre) * a(31, 32.5) : 0;
  // örtü: şişlik büyüdükçe örtü yükselir
  const sis = t < 46.5 ? .1 : .18; siskin.scale.set(1, sis, 1); ortuKur(1); ortu.position.y += sis * .4;
  sp.kok.visible = false;
  if (t < 9) {          // a: yakalama — kuryeler paketin düştüğü yerde zıplar
    kalabalik(t, PAKET_N > 14 ? 14 : PAKET_N, (i) => { const ps = paketVeri.filter((_, j) => j % 14 === i); const yakin = ps.find((p) => t - p.t0 > .8 && t - p.t0 < 1.2) || ps[0];
      return { x: yakin.x1 + .006, z: yakin.z1, yon: -Math.PI / 2, y: .0002 + ps.reduce((s, p) => s + hop(t, p.t0 + .78, .6), 0), bakYukari: true }; });
  } else if (t < 19) {  // b: rekor koşusu, kaldırımda alkışlayan kuryeler
    kalabalik(t, 16, (i) => ({ x: -11.3 + i * .07, z: .705 + (i % 2) * .012, yon: 0, y: .0002 + (t > 12.6 ? hop(t, 12.6 + i * .05 + (i % 3) * .3) + hop(t, 15.6 + (i % 4) * .12, .4) : 0) }));
    sp.kok.visible = true; const kosu = t < 13.6, x = kosu ? lerp(-12.2, -10.28, aral(t, 10.2, 13.6) ** .8) : -10.28;
    const zip = kosu ? kos(sp, t * 28, 1) : (kos(sp, 0, 0), 0);
    sp.kok.position.set(x, .0002 + zip * SAKIN, .78);
    sp.kok.rotation.y = kosu ? Math.PI / 2 : lerp(Math.PI / 2, Math.PI, a(13.6, 14.2));
    const reverans = a(15.2, 15.8) * (1 - a(17, 17.6)); sp.govdeG.rotation.x = reverans * .9; sp.kol[1].rotation.set(-reverans * 1.4, 0, .4);
    ifadeUygula(sp, { bak: [0, -reverans * .5], kapak: .1 + reverans * .5 + kirp(t, [14.4]), kas: [.6, .6], agiz: .95 });
  } else if (t < 30) {  // c: ambar kuyruğu
    kalabalik(t, 12, (i) => { const p = KUYRUK[i], it = i === 0 && t > 25.6 && t < 26.6 ? Math.sin((t - 25.6) * Math.PI) * .012 : 0;
      return { x: p.x, z: p.z - it, yon: Math.PI, y: .0002 + Math.abs(Math.sin(t * 1.3 + i)) * .002 * SAKIN * 30 * .01, faz: 0 }; });
    sp.kok.visible = true;
    let sx = 5.72, sz = 4.2;
    if (t < 21.5) { sx = 5.72; sz = lerp(5.0, 4.12, a(19.4, 21.5)); }
    else if (t < 24.5) { sz = 4.12; }
    else if (t < 25.6) { sx = lerp(5.72, 5.69, a(24.5, 25.6)); sz = lerp(4.12, 3.43, a(24.5, 25.6)); }   // araya kaynar
    else if (t < 27) { sx = 5.69; sz = lerp(3.43, 3.6, a(25.6, 26.2)); }                                // itilir
    else { sx = lerp(5.69, 5.66, a(27, 29)); sz = lerp(3.6, 4.02, a(27, 29)); }                        // sonuna geçer
    const yuruyor = (t > 19.4 && t < 21.5) || (t > 24.5 && t < 25.6) || t > 27;
    const zip = yuruyor ? kos(sp, t * 16, .5) : (kos(sp, 0, 0), 0);
    sp.kok.position.set(sx, .0002 + zip * SAKIN, sz); sp.kok.rotation.y = t > 27 ? 0 : Math.PI;
    const vur = t > 22 && t < 24.4 ? Math.max(0, Math.sin((t - 22) * 14)) * .5 : 0; sp.bacak[1].rotation.x -= vur;
    const kizgin = a(26, 26.4); const sinsi = a(24.2, 24.6) * (1 - a(25.8, 26));
    ifadeUygula(sp, { bak: sinsi ? [.7, 0] : [0, .1], kapak: .15 + sinsi * .3 + kizgin * .2 + kirp(t, [20.6, 23.3]), kapakEgim: kizgin * .6, kas: [-kizgin * .5, -kizgin * .5], agiz: kizgin ? -.6 : sinsi ? .5 : -.1 });
  } else if (t < 40) {  // d: gece nöbeti — Bekçi kulübe kapısında kuleyi dinler
    kalabalik(t, 0, () => null); geceNobeti(t, 30);
  } else {              // e: C47 önünden geçen Spark
    kalabalik(t, 0, () => null);
    if (t > 43.5 && t < 46.5) { sp.kok.visible = true; const zip = kos(sp, t * 28, 1); sp.kok.position.set(lerp(-8.7, -7.7, aral(t, 43.7, 46.3)), .0002 + zip * SAKIN, .78); sp.kok.rotation.y = Math.PI / 2;
      ifadeUygula(sp, { bak: [-.6, .1], kapak: .1, agiz: .6, kas: [.3, .3] }); }
  }
  sp.percem.scale.setScalar(1 + .08 * Math.sin(t * 29));
}

// ---------- KESİNTİSİZ ÇEKİM: çekim listesindeki duraklar arasında kamera kesmeden uçar ----------
// Liste: [başla, bitir, kamera0, kamera1, bakış0, bakış1] (kart-yerel). Her çekimin başında önceki çekimin son pozundan
// buraya geçiş yapılır; mesafe büyükse çatıların üstünden kavis çizer. Geçiş süresi mesafeyle artar (0,9–3,5 sn).
const _k0 = new THREE.Vector3(), _k1 = new THREE.Vector3(), _h0 = new THREE.Vector3(), _h1 = new THREE.Vector3();
function cekimPoz(c, t, kp, kh) { const k = yumusak(aral(t, c[0], c[1])); kp.lerpVectors(c[2], c[3], k); kh.lerpVectors(c[4], c[5], k); }
function gecisSuresi(a, b) { return Math.min(3.5, .9 + a.distanceTo(b) * .18); }
function ucus(a, ah, b, bh, u, kp, kh) {   // a→b kavisli uçuş, bakış da yumuşak döner
  const d = a.distanceTo(b), uzak = d > .35, e = uzak ? yumusak2(aral(u, .18, .82)) : yumusak2(u);   // uzaksa: önce yüksel, sonra ilerle, sonra in
  kp.lerpVectors(a, b, e); kh.lerpVectors(ah, bh, yumusak(Math.min(1, u * 1.15)));
  if (uzak) kp.y += Math.sqrt(Math.sin(Math.PI * u)) * Math.max(.2, Math.min(1.6, d * .22));
}
function kesintisizKamera(L, t, kp, kh) {
  let i = L.findIndex((c) => t < c[1]); if (i < 0) i = L.length - 1;
  const c = L[i]; cekimPoz(c, t, kp, kh);
  if (i > 0) { const o = L[i - 1]; cekimPoz(o, o[1], _k0, _h0); cekimPoz(c, c[0] + gecisSuresi(_k0, c[2]), _k1, _h1);
    const g = gecisSuresi(_k0, c[2]); if (t < c[0] + g) ucus(_k0, _h0, _k1, _h1, aral(t, c[0], c[0] + g), kp, kh); }
  kp.y += YB; kh.y += YB;
}

// ---------- KAMERA ÇARPIŞMA KONTROLÜ: render/önizleme öncesi kamera yolunu engellere karşı tarar ----------
function engelde(p, pay = .004) {
  const x = p.x, y = p.y - YB, z = p.z;
  if (y < .004) return 'zemin';
  for (const b of buyuyen) if (Math.abs(x - b.x) < b.sx / 2 + pay && Math.abs(z - b.z) < b.sz / 2 + pay && y < b.sy + pay) return 'bina';
  for (const [cx, cz, s] of kaps) if (Math.hypot(x - cx, z - cz) < .4 * s + pay && y < s + .02) return 'kule';
  if (Math.hypot(x - CPU.x, z - CPU.z) < 4.65 && y < 4.0) return 'saray';
  if (Math.hypot(x - CAN.x, z - CAN.z) < .62 && y < 1.0) return 'çan';
  if (SH) { const e = SH.engel(p); if (e) return e; }
  if (MOD !== 'shorts' && (((Math.abs(x + 17.5) < .45 || Math.abs(x - 28.5) < .45) && z > -14.8 && z < 31.8) || ((Math.abs(z + 14.5) < .45 || Math.abs(z - 31.5) < .45) && x > -17.8 && x < 28.8))) { if (y < 13.2) return 'kasa'; }
  const K = window.__kulube.position; if (Math.abs(x - K.x) < .14 && Math.abs(z - K.z) < .11 && y < .16) return 'kulübe';
  if (x < -12.93 && z < 2.05 && z > -11.5 && y < 3.6) return 'kapılar';
  return null;
}
function kameraKontrol(kameraFn, t0, t1, ad) {
  const kp = new THREE.Vector3(), kh = new THREE.Vector3(); let n = 0, bas = null, tur = null;
  for (let t = t0; t <= t1 + .05; t += .05) { kameraFn(Math.min(t, t1), kp, kh); const e = t <= t1 ? engelde(kp) : null;
    if (e && bas === null) { bas = t; tur = e; } if (!e && bas !== null) { console.log(`[sahne] ÇARPIŞMA ${ad} ${bas.toFixed(2)}–${t.toFixed(2)} sn → ${tur}`); n++; bas = null; } }
  console.log(n ? `[sahne] toplam ${n} çarpışma aralığı` : `[sahne] çarpışma yok: ${ad}`);
}

// ---------- SAHNE 3 · "gece nöbeti" (reklamın yerine): Bekçi kulübe kapısında kuleyi dinler, örtünün altından ışık nabzı ----------
const C47_KILIF = c47.material[0];
function geceNobeti(t, t0) {
  const bk = KR.bk, u = t - t0, K = window.__kulube.position;
  bk.kok.visible = true; bk.kok.position.set(K.x + .05, .0045 + .02 * SAKIN, K.z + .118);
  durus(bk, t, { egil: .25 + .1 * Math.sin(u * .8), don: Math.atan2(C47X - (K.x + .05), C47Z - (K.z + .118)) * .6, nefesHiz: .7 });
  bk.govdeG.scale.y *= .9; bk.kol[1].rotation.set(-.4, 0, -.2); bk.kol[0].rotation.set(-.4, 0, .2);
  const nabiz = Math.max(0, Math.sin(u * 2.4)) ** 6;
  C47_KILIF.emissive = new THREE.Color(0xff9a40); C47_KILIF.emissiveIntensity = nabiz * .35;
  ifadeUygula(bk, { bak: [-.4, .5], kapak: .5 + nabiz * .2 + kirp(t, [t0 + 2.2, t0 + 6.4]), agiz: -.3 * yumusak(Math.min(1, u / 4)), kas: [-.3, -.3] });
}

// ---------- BÖLÜM MODU (?mod=bolum): bütün sahneler tek zaman çizelgesinde, geçişler kesintisiz ----------
const BOLUM = [];   // { ad, bas, sure, kamera(tLokal,kp,kh), guncelle(tLokal) }
function bolumEkle(ad, sure, kamera, guncelle) { const bas = BOLUM.length ? BOLUM[BOLUM.length - 1].bas + BOLUM[BOLUM.length - 1].sure : 0; BOLUM.push({ ad, bas, sure, kamera, guncelle }); }
function oyunculariSifirla() {
  KR.sp.kok.visible = false; KR.bk.kok.visible = false; EL.kok.visible = false; ortu.visible = false; ip.visible = false;
  KR.sp.govdeG.rotation.set(0, 0, 0); KR.sp.kok.rotation.order = 'XYZ'; KR.sp.boncuk.position.set(0, .45, -.31); C47_KILIF.emissiveIntensity = 0;
  kalabalik(0, 0, () => null); paketIm.count = PAKET_N; canCal(-99, 0); siskin.scale.set(1, .001, 1); (window.__sifirla || []).forEach((f) => f());
}
function bolumBul(t) { let s = BOLUM[0]; for (const b of BOLUM) if (t >= b.bas) s = b; return s; }

const SAHNE_TANIM = { s00: [25, s00Kamera, s00Guncelle], s01: [50, s01Kamera, s01Guncelle], s02: [36, s02Kamera, s02Guncelle], s03: [50, s03Kamera, s03Guncelle] };
function gecisEkle(sure, a, b) { const A = SAHNE_TANIM[a], B = SAHNE_TANIM[b];
  bolumEkle(`${a}→${b}`, sure, (u, kp, kh) => { A[1](A[0], _k0, _h0); B[1](0, _k1, _h1); ucus(_k0, _h0, _k1, _h1, u / sure, kp, kh); }, () => B[2](0)); }
for (const [ad, gecis] of [['s00', 0], ['s01', 0], ['s02', 4], ['s03', 3]]) {
  if (gecis) gecisEkle(gecis, BOLUM[BOLUM.length - 1].ad, ad);
  const [sure, k, g] = SAHNE_TANIM[ad]; bolumEkle(ad, sure, k, g);
}
let BOLUM_SURE = BOLUM[BOLUM.length - 1].bas + BOLUM[BOLUM.length - 1].sure;
if (MOD === 'bolum') { kart.add(kgIm, kgGoz, kgBebek, kgBoncuk, kgBacak, KR.sp.kok, KR.bk.kok, ...krIsik); scene.add(EL.kok); }

// ---------- SAHNE 4 · YÜK (2:40–3:30) — ?mod=s04 ----------
// Efektler: monitörde yükleme çubuğu, saray ısısı, voltaj halkaları, çatlak şişlik, kayan örtü, akan kule, damlayan boncuk.
const monitorEkranMesh = monitor.children.find((m) => m.material && m.material.map), monitorTuval = monitorEkranMesh.material.map.image;
const monitorTemiz = (() => { const c = document.createElement('canvas'); c.width = monitorTuval.width; c.height = monitorTuval.height; c.getContext('2d').drawImage(monitorTuval, 0, 0); return c; })();
function monitorYukleme(p) {   // p: 0..1 — yazısız yükleme çubuğu; p<0 → normal ekran
  const x = monitorTuval.getContext('2d'); x.drawImage(monitorTemiz, 0, 0);
  if (p >= 0) { x.fillStyle = 'rgba(5,10,20,.75)'; x.fillRect(212, 230, 600, 116); x.strokeStyle = '#9fd0ff'; x.lineWidth = 4; x.strokeRect(262, 272, 500, 34);
    x.fillStyle = '#bfe6ff'; x.fillRect(268, 278, 488 * p, 22); }
  monitorEkranMesh.material.map.needsUpdate = true;
}
kanat.material = alu.clone();                                                     // soğutucu kanatları ısınabilsin
const SARAY_ALTIN = new THREE.Color(0xffb050), SARAY_BEYAZ = new THREE.Color(0xfff2e0);
function sarayIsi(k) {   // k: 0 normal … 1 beyaz-sıcak
  altin.emissive.copy(SARAY_ALTIN).lerp(SARAY_BEYAZ, k); altin.emissiveIntensity = .6 + k * 2.4;
  kanat.material.emissive.setRGB(1, .45 + .4 * k, .2 + .5 * k); kanat.material.emissiveIntensity = k * .55;
  sarayIsik.color.copy(SARAY_ALTIN).lerp(SARAY_BEYAZ, k); sarayIsik.intensity = 1.5 + k * 6;
}
// voltaj halkaları: saraydan yayılan yer seviyesinde ışık halkaları
const halkaV = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.97, 1, 160), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xbfe8ff).multiplyScalar(2), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.set(CPU.x, .012, CPU.z); m.visible = false; kart.add(m); return m; });
function voltajHalkalari(t, siddet, aralik = 1.3) {
  halkaV.forEach((m, i) => { const u = ((t / aralik + i / 4) % 1); m.visible = siddet > 0; m.scale.setScalar(4.7 + u * 14); m.material.opacity = siddet * (1 - u) * .9; m.position.y = .012 + u * .004; });
}
// çatlak şişlik dokusu
const siskinNormalHarita = siskin.material.map;
const catlakHarita = doku(tuval(512, 512, (x, w, h) => { x.drawImage(kapakUst.image, 0, 0, w, h); x.strokeStyle = 'rgba(20,12,6,.85)'; x.lineWidth = 3;
  for (let i = 0; i < 9; i++) { let px = w / 2 + R(-30, 30), py = h / 2 + R(-30, 30); x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 7; j++) { px += R(-40, 40); py += R(-40, 40); x.lineTo(px, py); } x.stroke(); } }));
// akan sıvı: kulenin tepesinden aşağı uzayan koyu amber şeritler (kameraya bakan yüzde)
const AKIS_N = 14, akisIm = new THREE.InstancedMesh(box(1, 1, 1), M({ color: 0x3a1c06, roughness: .15, metalness: .3, emissive: 0xff8a20, emissiveIntensity: .35 }), AKIS_N);
akisIm.frustumCulled = false; kart.add(akisIm);
const AKIS = Array.from({ length: AKIS_N }, () => ({ a: R(.25, 1.35), hiz: R(.05, .14), gec: R(0, 3), en: R(.008, .02) }));
function akis(t0, t) { AKIS.forEach((s, i) => { const L = Math.max(0, Math.min(.9, (t - t0 - s.gec) * s.hiz)); const r = .403;
  if (L <= 0) { yerlestir(akisIm, i, 0, -5, 0, 0, 0, 0, 0); return; }
  yerlestir(akisIm, i, C47X + Math.cos(s.a) * r, 1.0 - L / 2, C47Z + Math.sin(s.a) * r, -s.a + Math.PI / 2, s.en, L, .004); }); akisIm.instanceMatrix.needsUpdate = true; }
// boncuktan damlayan ışık
const DAMLA_N = 18, damlaIm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x8ff4ff).multiplyScalar(1.6), transparent: true, opacity: .8 }), DAMLA_N);
damlaIm.frustumCulled = false; kart.add(damlaIm);
function damla(t, kaynak, siddet) { for (let i = 0; i < DAMLA_N; i++) { const u = ((t * .7 + i / DAMLA_N) % 1);
  if (siddet <= 0) { yerlestir(damlaIm, i, 0, -5, 0, 0, 0, 0, 0); continue; }
  yerlestir(damlaIm, i, kaynak.x + Math.sin(i * 7.3) * .002, kaynak.y - u * .01, kaynak.z + Math.cos(i * 3.1) * .002, 0, .0009 * siddet * (1 - u), .0012 * siddet * (1 - u), .0009 * siddet * (1 - u)); }
  damlaIm.instanceMatrix.needsUpdate = true; }
const BONCUK_RENK = KR.sp.boncuk.material.color.clone();

if (MOD === 's04') { kart.add(kgIm, kgGoz, kgBebek, kgBoncuk, kgBacak, KR.sp.kok, KR.bk.kok, ...krIsik); }
const S4_MASA = [V(-35, 24, 10), V(-44, 24, -33)];   // monitör çekimi (kart-yerel: y − YB)
const S4_CEKIM = [
  [8.5, 13, V(-6.8, .3, 1.6), V(-6.55, .27, 1.35), V(-2, 1.4, -3), V(-2, 1.6, -3)],                        // 4.2 saray beyaz-sıcak
  [13, 18, V(-10.7, .03, .8), V(-10.45, .03, .8), V(-9, .02, .8), V(-8.9, .022, .8)],                        // 4.3 voltaj dalgaları, koşuşturma
  [18, 20.5, V(-7.82, 1.55, .6), V(-7.85, 1.5, .57), V(-8.4, 1.06, .05), V(-8.4, 1.0, .05)],                // 4.4a örtü kayar, çatlak şişlik
  [20.5, 24.5, V(-8.11, .02, .5), V(-8.115, .02, .495), V(-8.19, .017, .44), V(-8.19, .017, .44)],          // 4.4b Bekçi koşar, sırtını dayar
  [24.5, 28.5, V(-8.158, .02, .486), V(-8.162, .02, .48), V(-8.19, .021, .43), V(-8.19, .021, .43)],        // 4.5 yakın plan: zorlanma
  [28.5, 34, V(-8.0, .022, .66), V(-8.005, .021, .655), V(-8.45, .013, .78), V(-8.215, .007, .53)],              // 4.6 Spark fırlatılır
  [34, 39, V(-8.165, .012, .6), V(-8.17, .011, .595), V(-8.215, .006, .52), V(-8.215, .006, .52)],          // 4.7 Spark yerde sönüyor
  [39, 44, V(-8.162, .021, .482), V(-8.164, .021, .479), V(-8.19, .021, .43), V(-8.19, .021, .43)],             // 4.8a karar: Bekçi'nin yüzü (kule mi, Spark mı)
  [44, 48, V(-8.07, .021, .64), V(-8.08, .021, .635), V(-8.19, .012, .5), V(-8.2, .012, .52)],               // 4.8b kuleyi bırakıp Spark'a gider
  [48, 54, V(-7.84, .06, .86), V(-7.86, .075, .85), V(-8.32, .45, .2), V(-8.34, .5, .17)]];                // 4.9 kule akıyor, şehir titriyor
function s04Kamera(t, kp, kh) {
  if (t < 4) { kp.set(S4_MASA[0].x - t * .6, S4_MASA[0].y + YB - t * .3, S4_MASA[0].z - t * 1.5); kh.copy(S4_MASA[1]).y += YB; return; }
  if (t < 8.5) {   // monitörden kasaya ve saraya dalış (Sahne 0 ile aynı dil)
    const a = V(S4_MASA[0].x - 2.4, S4_MASA[0].y + YB - 1.2, S4_MASA[0].z - 6), ah = S4_MASA[1].clone(); ah.y += YB;
    const hedef = S4_CEKIM[0][2].clone(), hedefH = S4_CEKIM[0][4].clone(); hedef.y += YB; hedefH.y += YB;
    if (t < 6) { const k = yumusak(aral(t, 4, 6)); kp.copy(new THREE.CatmullRomCurve3([a, V(-21, 33, 17), PT]).getPoint(k)); kh.lerpVectors(ah, HT, k); return; }
    const k = yumusak(aral(t, 6, 8.5)), h0 = PT.y - YB, h1 = hedef.y - YB, ky = yumusak(Math.min(1, k * 2.4));
    kp.set(lerp(PT.x, hedef.x, ky), YB + h0 * Math.pow(h1 / h0, k), lerp(PT.z, hedef.z, ky)); kh.lerpVectors(HT, hedefH, yumusak(aral(k, .2, 1))); return;
  }
  kesintisizKamera(S4_CEKIM, t, kp, kh);
  if (t > 48) { const s = .004 * yumusak(aral(t, 48, 50)); kp.x += Math.sin(t * 37) * s; kp.y += Math.sin(t * 29) * s * .6; }   // sarsıntı
}
function s04Guncelle(t) {
  const { sp, bk } = KR, a = (x, y) => yumusak(aral(t, x, y)), K = window.__kulube.position;
  monitorYukleme(t < 8.5 ? Math.min(1, t / 3.6) : -1);
  sarayIsi(a(8.5, 12.5));
  pervane.rotation.y -= t * 9 * a(8, 12);                                                 // fan kükrer
  DALGA.uZaman.value = t; DALGA.uTitre.value = t < 13 ? 0 : t < 30 ? .35 : t < 44 ? .18 : .2 + .6 * a(46, 50);
  voltajHalkalari(t, t > 12.5 && t < 34 ? 1 : t > 46 ? 1.2 : 0, t > 46 ? .8 : 1.3);
  // kule: şişlik büyür, örtü kayar, sonra akar
  siskin.material.map = t > 18 ? catlakHarita : siskinNormalHarita; siskin.material.needsUpdate = true;
  siskin.scale.set(1, lerp(.2, .5, a(18, 48)) * (1 + .04 * Math.sin(t * 9) * (t > 44)), 1);
  if (t < 18.5) { ortuKur(1); ortu.position.y += .1; } else if (t < 20.6) { const u = a(18.5, 20.6); ortu.visible = true; ortu.position.set(C47X + u * .35, 1.1 - u * u * .9, C47Z + u * .25); ortu.rotation.set(u * .5, 0, -u * 1.1); }
  else ortu.visible = false;
  if (t < 18.5) ortu.rotation.set(0, 0, 0);
  akis(46.5, t);
  // ---- Bekçi ----
  bk.kok.visible = true;
  const kapi = V(K.x + .05, 0, K.z + .118);
  const kosu = a(20.6, 21.9), git = a(44, 47.4);
  const bkP = new THREE.Vector3().lerpVectors(kapi, BK_POZ, kosu).lerp(V(-8.17, 0, .555), git);
  const yuruyor = (t > 20.6 && t < 21.9) || (t > 44 && t < 47.4);
  const dayan = a(21.6, 22.2) * (1 - a(43, 44)), titre = dayan * (Math.sin(t * 41) * .5 + Math.sin(t * 23) * .5);
  let don = Math.atan2(BK_POZ.x - kapi.x, BK_POZ.z - kapi.z);
  don = lerp(don, BK_YON + Math.PI, a(21.6, 22.2));                                              // sırtı kuleye
  don = lerp(don, Math.atan2(-8.215 - bkP.x, .52 - bkP.z), a(43, 44));                            // Spark'a döner
  durus(bk, t, { egil: lerp(.15, -.18, dayan) + git * 0 + a(47.4, 48.4) * .5, don, nefesHiz: dayan ? 2.6 : 1 });
  bk.kok.position.set(bkP.x + titre * .0004, .023 * SAKIN + .0045, bkP.z);
  const ad = yuruyor ? Math.sin(t * 15) : 0; bk.bacak[0].rotation.x = ad * .6 - dayan * .3; bk.bacak[1].rotation.x = -ad * .6 + dayan * .3;
  if (dayan > .01) { bk.kol[0].rotation.set(-.3 + dayan * 1.2, 0, .9 * dayan); bk.kol[1].rotation.set(-.3 + dayan * 1.2, 0, -.9 * dayan); }
  else { bk.kol[0].rotation.set(-.3 - a(47.4, 48.4) * .9, 0, .15); bk.kol[1].rotation.set(-.3 - a(47.4, 48.4) * .9, 0, -.15); }
  const kuleyeBak = a(39.2, 39.8) * (1 - a(41, 41.5)), sparkaBak = a(41.2, 41.8);
  ifadeUygula(bk, { bak: [sparkaBak * -.7 + kuleyeBak * .2, kuleyeBak * .9 - sparkaBak * .5],
    kapak: Math.min(1, lerp(.45, .82, dayan * (1 - kuleyeBak - sparkaBak * .7)) + kirp(t, [24.2, 42.6, 46.0])),
    kapakEgim: dayan * .55 * (1 - sparkaBak) - sparkaBak * .4, kas: [-dayan * .9 + sparkaBak * .6, -dayan * .9 + sparkaBak * .6], agiz: -dayan * .7 - sparkaBak * .2 });
  // ---- Spark ----
  const sp_ = t > 28.5;
  sp.kok.visible = sp_;
  if (sp_) {
    const P0 = V(-8.95, 0, .78), P1 = V(-8.2, 0, .78), P2 = V(-8.215, 0, .52);
    let p, zip = 0, yatik = 0;
    if (t < 29.8) { p = new THREE.Vector3().lerpVectors(P0, P1, aral(t, 28.5, 29.8)); zip = kos(sp, t * 28, 1) * SAKIN; sp.kok.rotation.set(0, Math.PI / 2, 0); }
    else if (t < 30.8) { const u = aral(t, 29.8, 30.8); p = new THREE.Vector3().lerpVectors(P1, P2, u); zip = Math.sin(u * Math.PI) * .05 + .0045 * u; kos(sp, 0, 0);
      sp.kok.rotation.set(u * Math.PI * 3, Math.PI / 2 + u, u * 1.4); }
    else { p = P2.clone(); zip = .0045; kos(sp, 0, 0); yatik = 1; sp.kok.rotation.set(0, -.6, Math.PI / 2 - .15); }
    sp.kok.position.set(p.x, zip + (yatik ? .006 : 0), p.z);
    const sok = a(29.8, 30), yarim = a(30.8, 32);
    ifadeUygula(sp, { bak: yatik ? [lerp(0, .5, a(41, 42)), 0] : [0, .1], kapak: yatik ? Math.min(1, .7 - a(41, 42) * .2 + kirp(t, [36.5])) : .05,
      kapakEgim: -yarim * .4, kas: yatik ? [-.4, -.4] : [sok, sok], agiz: yatik ? -.35 : lerp(.7, -.2, sok) });
    const sonum = yatik ? lerp(1, .18, a(30.8, 38)) * (.85 + .15 * Math.sin(t * 17)) : 1;
    sp.boncuk.material.color.copy(BONCUK_RENK).multiplyScalar(sonum); sp.isik.intensity = .0004 * sonum;
    sp.percem.scale.setScalar(yatik ? .6 + .1 * sonum : 1 + .08 * Math.sin(t * 29));
    const bw = sp.boncuk.getWorldPosition(new THREE.Vector3()); kart.worldToLocal(bw);
    damla(t, bw, yatik ? sonum * 1.0 : 0);
  } else damla(t, V(0, 0, 0), 0);
  // ---- kalabalık: dalgada koşuşturan kuryeler (4.3) ----
  if (t > 12.5 && t < 18.5) kalabalik(t, 22, (i) => { const yon = i % 2 ? 1 : -1, x = -10.9 + ((i * .37 + yon * (t - 12.5) * .18) % 1.8 + 1.8) % 1.8;
    return { x, z: .72 + (i % 5) * .035, yon: yon * Math.PI / 2, y: Math.abs(Math.sin(t * 20 + i)) * .07 * SAKIN, faz: t * 20 + i }; });
}

// bölüm modunda sıfırlama ve kayıt
(window.__sifirla = window.__sifirla || []).push(() => { DALGA.uTitre.value = 0; halkaV.forEach((m) => { m.visible = false; }); siskin.material.map = siskinNormalHarita;
  akis(1e9, 0); damla(0, V(0, 0, 0), 0); sarayIsi(0); KR.sp.boncuk.material.color.copy(BONCUK_RENK); KR.sp.isik.intensity = .0004; KR.sp.kok.rotation.set(0, 0, 0); ortu.rotation.set(0, 0, 0); });
SAHNE_TANIM.s04 = [54, s04Kamera, s04Guncelle];
{ const sure = 4.5, A = SAHNE_TANIM.s03, B = SAHNE_TANIM.s04;   // Sahne 3 → 4: kamera kasadan yükselip masaya, monitöre döner
  bolumEkle('s03→s04', sure, (u, kp, kh) => { A[1](A[0], _k0, _h0); B[1](0, _k1, _h1); const k = yumusak2(u / sure);
    kp.copy(new THREE.CatmullRomCurve3([_k0.clone(), PT, V(-21, 33, 17), _k1.clone()], false, 'centripetal').getPoint(k));
    kh.copy(k < .5 ? new THREE.Vector3().lerpVectors(_h0, HT, k * 2) : new THREE.Vector3().lerpVectors(HT, _h1, (k - .5) * 2)); }, () => B[2](0));
  bolumEkle('s04', ...SAHNE_TANIM.s04); }
BOLUM_SURE = BOLUM[BOLUM.length - 1].bas + BOLUM[BOLUM.length - 1].sure;

// ---------- SAHNE 5 · MAVİ (3:30–3:55, 25 sn) — ?mod=s05 ----------
// Güç kesilir (her şey söner ve donar), kapılardan buz mavisi bir ışık şehri doldurur (dışarıda mavi ekran). Sessizlikte Bekçi Spark'ı tutar.
const MAVI = new THREE.Color(0x2b5cff), MAVI_GOK = new THREE.Color(0x0a1d4a), NORMAL_GOK = scene.background.clone(), NORMAL_SIS = scene.fog.color.clone();
const maviIsik = new THREE.DirectionalLight(0x5a86ff, 0); maviIsik.position.set(-40, 6, 1); maviIsik.target.position.set(0, YB, 0); scene.add(maviIsik, maviIsik.target);
function maviEkran(k) {   // k: 0 normal … 1 tamamen mavi
  scene.background.copy(NORMAL_GOK).lerp(MAVI_GOK, k); scene.fog.color.copy(NORMAL_SIS).lerp(MAVI_GOK, k);
  maviIsik.intensity = k * 1.6; gok.color.setRGB(.1 + k * .05, .14 + k * .1, .25 + k * .45);
  if (k > 0) { portMat.color.copy(MAVI).multiplyScalar(1 + 2 * k); kapiIsik.color.copy(MAVI); kapiIsik.intensity = k * .8; }
}
if (MOD === 's05') { kart.add(kgIm, kgGoz, kgBebek, kgBoncuk, kgBacak, KR.sp.kok, KR.bk.kok, ...krIsik); }
const BK5 = V(-8.172, 0, .556), SP5_YON = Math.atan2(-8.215 - BK5.x, .52 - BK5.z);   // Sahne 4'te Bekçi'nin diz çöktüğü yer
const S5_CEKIM = [
  [0, 3, V(-7.86, .075, .85), V(-7.86, .075, .85), V(-8.34, .5, .17), V(-8.34, .48, .18)],          // 5.1 güç kesilir (4.9'un açısı)
  [3, 9, V(-7.55, .24, .82), V(-7.6, .22, .8), V(-12.9, .5, .8), V(-12.9, .45, .8)],                // 5.2 mavi ışık kapılardan dolar
  [9, 17, V(-8.228, .017, .508), V(-8.224, .0165, .512), V(-8.176, .012, .553), V(-8.177, .0125, .553)], // 5.3 Bekçi Spark'ı tutar
  [17, 25, V(-8.2, .036, .534), V(-8.199, .035, .535), V(-8.183, .011, .547), V(-8.183, .0112, .547)]]; // 5.4 Spark gözlerini açar (yukarıdan, Bekçi'nin karşısından)
function s05Kamera(t, kp, kh) { kesintisizKamera(S5_CEKIM, t, kp, kh); }
function s05Guncelle(t) {
  const { sp, bk } = KR, a = (x, y) => yumusak(aral(t, x, y));
  // güç kesilir: ışıklar birkaç kez titreyip söner; her şey donar
  const sonme = t < .4 ? 1 : t < 1.4 ? (Math.sin(t * 40) > 0 ? .6 : .1) * (1 - a(.4, 1.4)) : 0;
  DALGA.uGuc.value = sonme; DALGA.uTitre.value = 0; sarayIsi(0); sarayIsik.intensity = sonme * 2; altin.emissiveIntensity = .6 * sonme;
  pervane.rotation.y = -1.3;                                                   // fan durdu
  siskin.scale.set(1, .5, 1); siskin.material.map = catlakHarita; akis(0, 100);   // sıvı akmış, donmuş
  maviEkran(a(2.6, 6.5));
  // donmuş kuryeler: adım ortasında
  kalabalik(t, 14, (i) => ({ x: -10.6 + i * .2 + (i % 3) * .05, z: .72 + (i % 4) * .04, yon: (i % 2 ? 1 : -1) * Math.PI / 2, y: .0002, faz: 1.1 + i }));
  // Bekçi oturmuş, Spark kucağında
  bk.kok.visible = true; sp.kok.visible = true;
  durus(bk, t, { egil: .42 + .03 * Math.sin(t * .9), don: SP5_YON, nefesHiz: .5 });
  bk.kok.position.set(BK5.x, .0045 + .012 * SAKIN, BK5.z); bk.govdeG.scale.y *= .88;
  bk.bacak[0].rotation.x = -1.1; bk.bacak[1].rotation.x = -1.1;
  bk.kol[0].rotation.set(-1.15, 0, .55); bk.kol[1].rotation.set(-1.15, 0, -.55);
  const yorgun = .7 - a(18.5, 20.5) * .15;
  ifadeUygula(bk, { bak: [0, -.6 + a(19.5, 20.5) * .2], kapak: Math.min(1, yorgun + kirp(t, [12.3, 22.8])), kapakEgim: -.45, kas: [.35, .35], agiz: -.25 + a(20.5, 22) * .35 });
  const kucak = new THREE.Vector3(Math.sin(SP5_YON), 0, Math.cos(SP5_YON)).multiplyScalar(.0105).add(BK5);
  sp.kok.position.set(kucak.x, .0045 + .0075, kucak.z); sp.kok.rotation.order = 'YXZ'; sp.kok.rotation.set(-1.2, SP5_YON + Math.PI * .5, .15);   // sırtüstü, yüzü yukarı
  kos(sp, 0, 0); sp.govdeG.rotation.set(0, 0, 0);
  const uyan = a(18.2, 21.5);
  ifadeUygula(sp, { bak: [.15 * uyan, .6 * uyan], kapak: Math.min(1, lerp(.98, .3, uyan) + kirp(t, [22.4])), kapakEgim: -.3, kas: [.4 * uyan, .4 * uyan], agiz: -.15 + uyan * .2 });
  sp.boncuk.material.color.copy(BONCUK_RENK).multiplyScalar(.16 + .04 * Math.sin(t * 3)); sp.isik.intensity = .00006; sp.percem.scale.setScalar(.6);
  damla(t, V(0, 0, 0), 0);
}
(window.__sifirla = window.__sifirla || []).push(() => { DALGA.uGuc.value = 1; maviEkran(0); maviIsik.intensity = 0; gok.color.set(0x1b2440); portMat.color.set(0x9cc8ff); kapiIsik.color.set(0x9cc8ff); });
SAHNE_TANIM.s05 = [25, s05Kamera, s05Guncelle];
bolumEkle('s05', ...SAHNE_TANIM.s05);
BOLUM_SURE = BOLUM[BOLUM.length - 1].bas + BOLUM[BOLUM.length - 1].sure;

// ---------- SAHNE 6 · ZİNCİR (3:55–4:40, 45 sn) — ?mod=s06 ----------
// Spark son ışığını kuleye verir; donmuş kuryeler tek tek katılıp kulenin dibinde halka kurar; çan çalar, ışık kuleden şehre amber olarak yayılır.
if (MOD === 's06') { kart.add(kgIm, kgGoz, kgBebek, kgBoncuk, kgBacak, KR.sp.kok, KR.bk.kok, ...krIsik); }
const C47_YON = Math.atan2(.47, .185);                         // kuleden avluya bakan açı (x=cos, z=sin)
const halkaNokta = (aci, r = .432) => V(C47X + Math.cos(aci) * r, 0, C47Z + Math.sin(aci) * r);
const SP6 = halkaNokta(C47_YON), HALKA_N = 40;
const halkaVeri = Array.from({ length: HALKA_N }, (_, i) => {   // i=0: tereddüt eden kurye. Başlangıç: Sahne 5'te donmuş oldukları yer
  const k = i + 1, aci = C47_YON - k * .043;   // halka doğu/kuzeye büyür (güneyde kulübe var)
  const bas = i < 14 ? V(-10.6 + i * .2 + (i % 3) * .05, 0, .72 + (i % 4) * .04) : V(-10.8 - (i - 14) * .12, 0, .74 + (i % 3) * .05);
  const var_ = i === 0 ? 16.2 : 18 + Math.pow((i - 1) / (HALKA_N - 2), .8) * 12;
  const hedef = halkaNokta(aci); return { bas, hedef, aci, var_, yola: var_ - bas.distanceTo(hedef) / .32 };
});
const S6_CEKIM = [
  [0, 6, V(-8.245, .019, .6), V(-8.25, .019, .598), V(-8.2, .012, .53), V(-8.205, .013, .52)],          // 6.1 Spark doğrulur, durur
  [6, 12, V(-8.16, .02, .5), V(-8.165, .02, .495), V(-8.25, .015, .445), V(-8.252, .016, .44)],          // 6.2 boncuğunu kuleye bastırır
  [12, 18, V(-8.2, .025, .47), V(-8.205, .025, .475), V(-8.32, .012, .78), V(-8.27, .012, .55)],         // 6.3 bir kurye tereddüt eder, gelir
  [18, 30, V(-8.1, .045, .56), V(-7.98, .34, .78), V(-8.3, .01, .38), V(-8.4, 0, .12)],                  // 6.4 halka büyür (vinç)
  [30, 36, V(-7.98, .34, .78), V(-7.5, 1.9, 1.7), V(-8.4, 0, .12), V(-8.6, .2, -.3)],                    // 6.5 çan, ışık şehre yayılır
  [36, 45, V(-8.155, .021, .505), V(-8.16, .02, .5), V(-8.245, .016, .45), V(-8.245, .016, .448)]];      // 6.6 Bekçi elini Spark'ın omzuna koyar
function s06Kamera(t, kp, kh) { kesintisizKamera(S6_CEKIM, t, kp, kh); }
function s06Guncelle(t) {
  const { sp, bk } = KR, a = (x, y) => yumusak(aral(t, x, y));
  // ---- güç ve ışık: mavi → (çan) → kuleden yayılan amber ----
  const yeniden = a(32, 33.2);
  maviEkran(1 - a(32.5, 36.5)); DALGA.uTitre.value = 0;
  DALGA.uGuc.value = yeniden * .8; DALGA.uOrigin.value.set(C47X, C47Z); DALGA.uWave.value = t < 32 ? -1 : (t - 32) * 3.2;
  gok.color.lerp(new THREE.Color(.32, .2, .1), yeniden * .5); scene.fog.color.lerp(new THREE.Color(.09, .055, .03), yeniden * .6);
  canCal(t, 32.2); sarayIsi(0); sarayIsik.intensity = yeniden * 1.5;
  pervane.rotation.y = -1.3 - Math.max(0, t - 33) ** 1.4 * .8;
  siskin.scale.set(1, .5 - a(33, 40) * .08, 1); siskin.material.map = catlakHarita; akis(0, 100);
  const katilan = halkaVeri.filter((h) => t > h.var_).length;
  C47_KILIF.emissive = new THREE.Color(0xffb060); C47_KILIF.emissiveIntensity = (t > 9.5 ? .08 : 0) + katilan * .012 + yeniden * .2;
  // ---- Spark: doğrulur → kuleye yürür → boncuğunu bastırır ----
  sp.kok.visible = true; bk.kok.visible = true;
  const kalk = a(1.2, 3.2), yuru = a(6, 9.2);
  const kucak = new THREE.Vector3(Math.sin(SP5_YON), 0, Math.cos(SP5_YON)).multiplyScalar(.0105).add(BK5);
  const ayak = V(-8.2, 0, .5), spP = new THREE.Vector3().lerpVectors(kucak, ayak, kalk).lerp(SP6, yuru);
  const kuleyeYon = Math.atan2(C47X - spP.x, C47Z - spP.z);
  sp.kok.rotation.order = 'YXZ';
  if (kalk < 1) { sp.kok.rotation.set(lerp(-1.2, 0, kalk), lerp(SP5_YON + Math.PI * .5, SP5_YON + Math.PI, kalk), lerp(.15, 0, kalk)); kos(sp, 0, 0); }
  else { sp.kok.rotation.set(0, lerp(SP5_YON + Math.PI, kuleyeYon, a(5.6, 6.4)), 0); if (t > 6 && t < 9.2) kos(sp, t * 14, .45); else kos(sp, 0, 0); }
  sp.kok.position.set(spP.x, .0045 + lerp(.0075, 0, kalk) + (t > 6 && t < 9.2 ? Math.abs(Math.sin(t * 14)) * .0008 : 0), spP.z);
  const bastir = a(9.2, 10.2);
  if (bastir > 0) { sp.kol[0].rotation.set(-1.45 * bastir, 0, -.15); sp.kol[1].rotation.set(-1.45 * bastir, 0, .15); }
  sp.boncuk.position.set(0, lerp(.45, .42, bastir), lerp(-.31, .36, bastir));
  const ver = a(10, 14);
  sp.boncuk.material.color.copy(BONCUK_RENK).multiplyScalar(lerp(.2, .9, bastir) * (1 - ver * .85)); sp.isik.intensity = .0003 * bastir * (1 - ver * .8);
  const dur = a(3.2, 4.0) * (1 - a(5.4, 5.9));   // ilk kez durur: Bekçi'ye bakar
  ifadeUygula(sp, { bak: dur ? [.5, -.2] : t < 12 ? [0, .15] : [.3 * a(13, 14), .1], kapak: Math.min(1, lerp(.35, .12, kalk) + kirp(t, [4.6, 15.2, 26.0, 41.0])),
    kapakEgim: -dur * .5 - ver * .2, kas: [dur * .7, dur * .7], agiz: t > 38 ? .35 * a(39, 41) : -dur * .15 });
  sp.percem.scale.setScalar(.6 + .3 * yeniden);
  // ---- Bekçi: oturur, Spark kalkınca ellerini izler; sonra gelip elini Spark'ın omzuna koyar ----
  const gel = a(36.5, 39.5), bkP = new THREE.Vector3().lerpVectors(BK5, halkaNokta(C47_YON - .09, .45), gel);
  durus(bk, t, { egil: lerp(.42, .12, a(36, 37)) + a(39.5, 40.5) * .25, don: lerp(SP5_YON, Math.atan2(SP6.x - bkP.x, SP6.z - bkP.z), a(36, 37)), nefesHiz: .6 });
  bk.kok.position.set(bkP.x, .0045 + lerp(.012, .023, a(36, 37)) * SAKIN, bkP.z); bk.govdeG.scale.y *= lerp(.88, 1, a(36, 37));
  const otur = 1 - a(36, 37), yuruBk = t > 36.5 && t < 39.5 ? Math.sin(t * 13) * .5 : 0;
  bk.bacak[0].rotation.x = -1.1 * otur + yuruBk; bk.bacak[1].rotation.x = -1.1 * otur - yuruBk;
  const titre = (1 - a(10, 18)) * Math.sin(t * 37) * .06;
  bk.kol[0].rotation.set(lerp(-1.15, -.3, kalk) + titre, 0, lerp(.55, .15, kalk)); bk.kol[1].rotation.set(lerp(-1.15, -.3, kalk) - titre - a(39.5, 40.5) * 1.1, 0, lerp(-.55, -.15, kalk) - a(39.5, 40.5) * .3);
  ifadeUygula(bk, { bak: [lerp(0, .4, kalk) * (1 - gel), -.5 + kalk * .3], kapak: Math.min(1, .68 - yeniden * .2 + kirp(t, [7.4, 21.0, 34.6, 43.0])), kapakEgim: -.4 + yeniden * .3, kas: [.4, .4], agiz: -.2 + a(40, 42) * .8 });
  // ---- kuryeler: donmuş yerlerinden çözülür, tek tek gelir, halka kurar ----
  kalabalik(t, Math.min(KURYE_N, HALKA_N), (i) => {
    const h = halkaVeri[i];
    if (i === 0 && t > 12 && t < 16.2) {   // tereddüt: bir ileri, bir geri, sonra gelir
      const ileri = Math.sin(Math.max(0, t - 12.5) * 2.4) * .02 * (1 - a(14.6, 15)), u = a(15, 16.2);
      const p = new THREE.Vector3(-8.32, 0, .8 - ileri).lerp(h.hedef, u);
      return { x: p.x, z: p.z, yon: Math.atan2(h.hedef.x - p.x, h.hedef.z - p.z), y: .0002 + (u > 0 && u < 1 ? Math.abs(Math.sin(t * 16)) * .06 * SAKIN : 0), faz: t * 16 * (u > 0 && u < 1), bakYukari: false };
    }
    if (t < (i === 0 ? 12 : h.yola)) { const p = i === 0 ? V(-8.32, 0, .8) : h.bas; return { x: p.x, z: p.z, yon: i === 0 ? Math.PI : Math.PI / 2, y: .0002, faz: 1.1 + i }; }
    const u = i === 0 ? 1 : Math.min(1, (t - h.yola) / (h.var_ - h.yola)), p = new THREE.Vector3().lerpVectors(h.bas, h.hedef, yumusak(u));
    const vardi = u >= 1, yon = vardi ? Math.atan2(C47X - p.x, C47Z - p.z) : Math.atan2(h.hedef.x - h.bas.x, h.hedef.z - h.bas.z);
    return { x: p.x, z: p.z + (p.z < .72 && p.z > .68 ? 0 : 0), yon, y: .0002 + (p.z < .68 ? .0045 : 0) + (vardi ? 0 : Math.abs(Math.sin(t * 18 + i)) * .06 * SAKIN), faz: vardi ? 0 : t * 18 + i };
  });
  damla(t, V(0, 0, 0), 0);
}
SAHNE_TANIM.s06 = [45, s06Kamera, s06Guncelle];
bolumEkle('s06', ...SAHNE_TANIM.s06);
BOLUM_SURE = BOLUM[BOLUM.length - 1].bas + BOLUM[BOLUM.length - 1].sure;

// ---------- SAHNE 7 · AYIN ALTINDA (4:40–5:00, 20 sn) — ?mod=s07 ----------
// Kule bakır bantla sarılmış. Bekçi ile Spark tepede oturup Ay'ı (CMOS pili) izler; Bekçi fenerini Spark'a verir, Spark yaşlıya yaslanır.
const bakir = M({ color: 0xc8743a, roughness: .35, metalness: 1 });
const bantlar = new THREE.Group(); bantlar.position.set(C47X, 0, C47Z); kart.add(bantlar); bantlar.visible = false;
for (const y of [.34, .61, .86]) { const b = add(new THREE.CylinderGeometry(.407, .407, .028, 64, 1, true), bakir, 0, y, 0, bantlar); b.material.side = THREE.DoubleSide; }
for (const r of [.5, -.7]) { const b = add(box(.82, .004, .045), bakir, 0, 1.006, 0, bantlar); b.rotation.y = r; }   // şişliğin üstünde çapraz yama
// Ay: pilin üstünde yumuşak bir hale
const ayHale = new THREE.Sprite(new THREE.SpriteMaterial({ map: yumusakNokta(), color: new THREE.Color(0xcfe0ff).multiplyScalar(1.4), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
ayHale.position.set(-9.5, .55, 9.5); ayHale.scale.setScalar(3.2); kart.add(ayHale);
// Spark'a geçecek fener: Bekçi'ninkinin kopyası
const spFener = KR.bk.fener.clone(true); spFener.position.set(.24, .5, -.16); spFener.scale.setScalar(.85); spFener.visible = false; KR.sp.govdeG.add(spFener);
if (MOD === 's07') { kart.add(KR.sp.kok, KR.bk.kok); }
const AY_YON = Math.atan2(9.5 - C47Z, -9.5 - C47X);                 // kuleden Ay'a açı (x=cos, z=sin)
const tepeNokta = (aci, r = .385) => V(C47X + Math.cos(aci) * r, 0, C47Z + Math.sin(aci) * r);
const SP7 = tepeNokta(AY_YON - .04), BK7 = tepeNokta(AY_YON + .04), OTUR_Y = 1.012, AY_DON = Math.atan2(Math.cos(AY_YON), Math.sin(AY_YON));
const S7_CEKIM = [
  [0, 5, V(-8.16, .02, .5), V(-8.43, 1.03, .58), V(-8.245, .016, .448), V(-8.445, 1.02, .44)],        // 7.1 kule boyunca yükseliş
  [5, 12, V(-8.392, 1.03, .49), V(-8.395, 1.0295, .487), V(-8.446, 1.021, .433), V(-8.446, 1.021, .433)], // 7.2 fener devri
  [12, 20, V(-8.43, 1.055, .3), V(-8.432, 1.05, .285), V(-9.3, .55, 8.5), V(-9.3, .5, 8.5)]];          // 7.3 arkadan: siluetler ve Ay
function s07Kamera(t, kp, kh) { kesintisizKamera(S7_CEKIM, t, kp, kh); }
function s07Guncelle(t) {
  const { sp, bk } = KR, a = (x, y) => yumusak(aral(t, x, y));
  // sakin amber şehir
  maviEkran(0); DALGA.uGuc.value = .8; DALGA.uTitre.value = 0; DALGA.uOrigin.value.set(C47X, C47Z); DALGA.uWave.value = 200;
  gok.color.setRGB(.24, .16, .1); scene.fog.color.setRGB(.06, .045, .03); sarayIsik.intensity = 1; pervane.rotation.y = -t * .5;
  bantlar.visible = true; siskin.scale.set(1, .12, 1); siskin.material.map = siskinNormalHarita; akisIm.visible = false;
  C47_KILIF.emissive = new THREE.Color(0xffb060); C47_KILIF.emissiveIntensity = .12;
  ayHale.material.opacity = .55; ay.material.emissiveIntensity = 1.2;
  // oturan iki karakter, bacaklar boşlukta sallanır
  sp.kok.visible = true; bk.kok.visible = true;
  const yasla = a(12.5, 14.5);
  durus(bk, t, { egil: .05, don: AY_DON, nefesHiz: .6 }); bk.kok.position.set(BK7.x, OTUR_Y, BK7.z);
  durus(sp, t, { egil: -.05, don: AY_DON, nefesHiz: .9 }); sp.kok.position.set(SP7.x, OTUR_Y + .002, SP7.z); sp.kok.rotation.set(0, AY_DON, -yasla * .32);
  for (const [r, f] of [[bk, 0], [sp, 1.3]]) { r.bacak[0].rotation.x = -1.45 + Math.sin(t * 1.6 + f) * .2; r.bacak[1].rotation.x = -1.45 + Math.sin(t * 1.6 + f + 1.4) * .2; }
  // fener devri: Bekçi uzanır (6–8), feneri çıkarır, Spark'a takar (8–9,6)
  const uzan = a(6, 7.4) * (1 - a(9.4, 10.6)), devir = t > 8.6;
  bk.fener.visible = !devir; spFener.visible = devir;
  bk.kol[0].rotation.set(-.3 - uzan * 1.3, 0, .15 + uzan * .9); bk.kol[1].rotation.set(-.3 - yasla * .5, 0, -.15 - yasla * .5);
  const kipir = t > 9.6 && t < 12.6 ? 1 : 0;
  sp.kol[0].rotation.set(-.6 * kipir + Math.sin(t * 7) * .35 * kipir, 0, -.25); sp.kol[1].rotation.set(-.6 * kipir + Math.sin(t * 6 + 1) * .35 * kipir, 0, .25 + yasla * .6);
  ifadeUygula(bk, { bak: [lerp(0, .5, a(5.5, 6.5) * (1 - a(10.5, 11.5))), .1], kapak: Math.min(1, .5 - yasla * .1 + kirp(t, [3.4, 11.2, 17.6])), agiz: .45 + yasla * .4, kas: [.2, .2] });
  ifadeUygula(sp, { bak: kipir ? [Math.sin(t * 3) * .5, -.3] : [-.4 * a(6, 7) * (1 - a(9.6, 10)), .15], kapak: Math.min(1, .2 + yasla * .35 + kirp(t, [2.2, 10.4, 16.0])),
    kas: [.3 + kipir * .3, .3 + kipir * .3], agiz: kipir ? .1 : .35 + yasla * .45 });
  sp.boncuk.material.color.copy(BONCUK_RENK).multiplyScalar(.35); sp.isik.intensity = .0001; sp.percem.scale.setScalar(.8);
  kalabalik(t, 0, () => null); damla(t, V(0, 0, 0), 0);
}
(window.__sifirla = window.__sifirla || []).push(() => { bantlar.visible = false; ayHale.material.opacity = 0; ay.material.emissiveIntensity = .35; spFener.visible = false; KR.bk.fener.visible = true; akisIm.visible = true; });
SAHNE_TANIM.s07 = [20, s07Kamera, s07Guncelle];
bolumEkle('s07', ...SAHNE_TANIM.s07);
BOLUM_SURE = BOLUM[BOLUM.length - 1].bas + BOLUM[BOLUM.length - 1].sure;

// ---------- SAHNE 8 · DIŞARISI (5:00–5:30, 30 sn) — ?mod=s08 ----------
// Kamera kasadan çıkar; parmak güç düğmesine basar; şehrin ışıkları söner, Ay parlamaya devam eder;
// el yeni kutunun üstüne konur ve kare Sahne 0'ın ilk karesine birebir oturur (döngü dikişi).
const DUGME = V(2, 12.2, 31.75);
const dugme = new THREE.Group(); dugme.position.copy(DUGME); scene.add(dugme);
add(new THREE.CylinderGeometry(1.0, 1.05, .35, 40), M({ color: 0x23262b, roughness: .35, metalness: .7 }), 0, 0, 0, dugme).rotation.x = Math.PI / 2;
const dugmeLed = add(new THREE.TorusGeometry(1.08, .08, 8, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x4aa8ff).multiplyScalar(2) }), 0, 0, .05, dugme); dugmeLed.castShadow = false;
const W2K = (v) => V(v.x, v.y - YB, v.z);                                         // kesintisiz kamera kart-yerel ister
const S00_KAM = S00[0][1].clone(), S00_BAK = S00[0][2].clone();
const S8_CEKIM = [
  [6, 11, W2K(V(18, 17, 52)), W2K(V(16, 16.5, 50)), W2K(V(2, 12.2, 31.7)), W2K(V(2, 12, 31.7))],     // 8.2 güç düğmesi
  [11, 17, W2K(V(-6, 30, 30)), W2K(V(-9, 28.5, 26)), W2K(V(-3, YB, 0)), W2K(V(-5, YB, 1))],           // 8.3 kasanın içi: ışıklar söner
  [17, 27, W2K(V(-30, 24, 30)), W2K(S00_KAM), W2K(V(-30, 5, 15)), W2K(S00_BAK)],                      // 8.4 el kutuya kayar
  [27, 30, W2K(S00_KAM), W2K(S00_KAM), W2K(S00_BAK), W2K(S00_BAK)]];                                    // dikiş: Sahne 0'ın ilk karesi
function s08Kamera(t, kp, kh) {
  if (t < 6) {   // kule tepesinden kasadan çıkış (Sahne 7'nin son pozundan)
    SAHNE_TANIM.s07[1](20, _k0, _h0); const hedef = V(18, 17, 52), hedefH = V(2, 12.2, 31.7), k = yumusak2(Math.max(0, Math.min(1, t / 6)));
    kp.copy(new THREE.CatmullRomCurve3([_k0.clone(), PT, V(-21, 33, 17), V(2, 30, 48), hedef], false, 'centripetal').getPoint(k));
    kh.copy(k < .45 ? new THREE.Vector3().lerpVectors(_h0, HT, k / .45) : new THREE.Vector3().lerpVectors(HT, hedefH, (k - .45) / .55)); return;
  }
  kesintisizKamera(S8_CEKIM, t, kp, kh);
}
const EL_BAS = { p: V(KUTU_UST.x + 2, KUTU_UST.y + 1.35, KUTU_UST.z + 2), r: new THREE.Euler(-.08, .18, -.12) };   // Sahne 0, t=0
function elIsaret(isaret) { EL.parmak.forEach((z, i) => z.forEach((g, j) => { g.rotation.x = -(i === 3 ? .05 : .95) * (j === 0 ? .5 : .75) * isaret - (1 - isaret) * .3 * (j === 0 ? .5 : .75); })); EL.bas[1].rotation.x = -.6 * isaret; }
function s08Guncelle(t) {
  const a = (x, y) => yumusak(aral(t, x, y));
  const tepe = t < 26;                                                              // kule tepesindeki ikili ve bantlar (dikişte görünmez)
  if (tepe) { s07Guncelle(20); akisIm.visible = false; }
  bantlar.visible = tepe; siskin.scale.set(1, tepe ? .12 : .001, 1); KR.sp.kok.visible = tepe; KR.bk.kok.visible = tepe;
  if (!tepe) { C47_KILIF.emissiveIntensity = 0; }
  // ---- şehir: düğmeye basılana kadar sakin amber; sonra ışıklar yavaşça söner, Ay kalır ----
  const bas_ = 8.6, son = a(bas_ + .3, 15);
  DALGA.uOrigin.value.set(C47X, C47Z); DALGA.uTitre.value = 0;
  if (t < 20) { DALGA.uGuc.value = .8 * (1 - son); DALGA.uWave.value = 200; } else { DALGA.uGuc.value = 1; DALGA.uWave.value = -1; }   // t≥20: Sahne 0'ın başlangıç durumu
  maviEkran(0); if (t < 20) { gok.color.setRGB(.24, .16, .1).lerp(new THREE.Color(0x1b2440), son); scene.fog.color.setRGB(.06, .045, .03).lerp(NORMAL_SIS, son); } else { gok.color.set(0x1b2440); scene.fog.color.copy(NORMAL_SIS); }
  sarayIsik.intensity = 1 - son; pervane.rotation.y = t < bas_ ? -t * .5 : -bas_ * .5 * (1 - a(bas_, 13)) ;
  { const led = t < bas_ ? 1 : 1 - a(bas_, bas_ + .25); dugmeLed.material.color.setRGB(.6 * led, 1.3 * led, 2 * led); }
  ayHale.material.opacity = .55 * (t < 20 ? 1 : 1 - a(20, 24)); ay.material.emissiveIntensity = lerp(1.2, .35, a(20, 24));
  kapiIsik.intensity = 0; ambarLamba.intensity = 0;
  renderer.toneMappingExposure -= .15 * a(bas_, 16);                               // Sahne 0'daki pozlamaya döner
  // ---- el: düğmeye basar → masada kayar → kutunun üstüne Sahne 0'ın pozuyla konur ----
  EL.kok.visible = t > 5.5;
  const dugmeEl = V(DUGME.x - 3.1, DUGME.y - .3, DUGME.z + 16.3);                   // işaret parmağının ucu düğmeye
  const bas = Math.max(0, Math.sin(aral(t, 8.2, 9.0) * Math.PI)) * .55;
  const gel = a(5.8, 7.8), git = a(10.5, 27.3);
  const yol = new THREE.Vector3().copy(dugmeEl).add(V(6, 4, 14)).lerp(dugmeEl, gel); yol.z -= bas;
  const kay = new THREE.CatmullRomCurve3([dugmeEl.clone(), V(-10, 10, 40), V(-36, 9.5, 26), EL_BAS.p.clone().add(V(0, 1.2, 1)), EL_BAS.p.clone()], false, 'centripetal').getPoint(git);
  EL.kok.position.copy(git > 0 ? kay : yol);
  EL.kok.rotation.set(lerp(-.25, EL_BAS.r.x, git), lerp(0, EL_BAS.r.y, git), lerp(0, EL_BAS.r.z, git));
  if (git < .98) elIsaret(1 - a(26, 27.3)); else elPoz(EL, .3, .4);
}
(window.__sifirla = window.__sifirla || []).push(() => { dugmeLed.material.color.setRGB(0, 0, 0); paketGuncelle(-99); });   // kapalı bilgisayar: düğme sönük (döngü başı = sonu)
if (MOD === 's08') { kart.add(KR.sp.kok, KR.bk.kok, ...krIsik); scene.add(EL.kok); }
SAHNE_TANIM.s08 = [30, s08Kamera, s08Guncelle];
bolumEkle('s08', ...SAHNE_TANIM.s08);
BOLUM_SURE = BOLUM[BOLUM.length - 1].bas + BOLUM[BOLUM.length - 1].sure;

// ---------- SHORTS (?mod=shorts): karaktersiz sonsuz döngü (9:16) ----------
// Masa → anakarta dalış → şehir yükselir → Bakır Cadde → bir evin 2. kat penceresi → içerideki oda = BU oda (ölçek SAKIN/170 ≈ 1/7200).
// Pencere bir portal: camın ardındaki görüntü, dış odanın eşlenmiş kameradan render'ı. Kamera camı geçince dış odaya ışınlanır; son kare = ilk kare.
const SH = MOD !== 'shorts' ? null : (() => {
  const s = SAKIN / 170, XW = -10.5, ZF = CZ + YOL_Y + KALDIRIM + .002;   // ev: Bakır Cadde'nin kuzey sırası, lamba direklerinin arası
  const O = V(-11, 75, 150);                                            // dış odada pencere merkezi (oda zemini y = −75, pencere düzlemi z = 150)
  const WV = V(XW, YB + KAT + 150 * s, ZF - .0006);                     // şehirde pencere merkezi: 2. kat döşemesi + 150 cm
  const icten = (o, h = new THREE.Vector3()) => h.set(WV.x - s * (o.x - O.x), WV.y + s * (o.y - O.y), WV.z - s * (o.z - O.z));
  const disari = (v, h = new THREE.Vector3()) => h.set(O.x - (v.x - WV.x) / s, O.y + (v.y - WV.y) / s, O.z - (v.z - WV.z) / s);
  const PW = 160 * s, PH = 140 * s;                                      // pencere 160 × 140 cm

  // --- kasa yok: anakart masada, pirinç ayaklar üstünde ---
  kasa.visible = false;
  for (const [x, z] of [[-14, -11], [14, -11], [-14, 11], [14, 11], [0, -11], [0, 11], [-7, 0], [8, 2]]) add(new THREE.CylinderGeometry(.35, .35, YB - .16, 14), pirinc, x, (YB - .16) / 2, z);

  // --- ev: önce yerindeki cadde binalarını kaldır ---
  const x0 = XW - .135, x1 = XW + .135, z0 = ZF - .001, z1 = ZF + .27;
  for (let i = buyuyen.length - 1; i >= 0; i--) { const b = buyuyen[i], rx = b.ry ? Math.max(b.sx, b.sz) * .72 : b.sx / 2, rz = b.ry ? rx : b.sz / 2;
    if (b.x + rx > x0 && b.x - rx < x1 && b.z + rz > z0 && b.z - rz < z1) {
      yerlestir(b.im, b.k, 0, -5, 0, 0, 0, 0, 0); if (b.cocuk) for (const c of b.cocuk) yerlestir(c.im, c.k, 0, -5, 0, 0, 0, 0, 0); buyuyen.splice(i, 1); } }
  const ev = new THREE.Group(); ev.position.set(XW, 0, ZF + .13); kart.add(ev);
  const evM = katMat(evTuval, 3, 2), ahsapK = M({ color: 0x3a2416, roughness: .7 });
  const sivaT = tuval(256, 256, (x, w, h) => { x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const g = 120 + R(-40, 40) | 0; x.fillStyle = `rgb(${g},${g},${g})`; x.fillRect(R(0, w), R(0, h), 2, 2); } });
  const siva = M({ color: 0xe0cba6, roughness: .9, normalMap: normalHaritasi(sivaT, 3, .5), normalScale: new THREE.Vector2(.4, .4) });   // ön cephe: sıvalı, tek büyük pencere öne çıksın
  add(box(.26, 3 * KAT, .26), [evM, evM, catiDuz, catiDuz, evM, siva], 0, 1.5 * KAT, 0, ev);
  add(box(.262, .0025, .004), ahsapK, 0, 2 * KAT, -.13 - .002, ev); add(box(.262, .0025, .004), ahsapK, 0, KAT, -.13 - .002, ev);   // kat silmeleri
  const uyku = M({ color: 0x0a0c10, emissive: 0xffb070, emissiveIntensity: .25, roughness: .3 });   // 3. kat: perdeli, loş iki pencere
  for (const sx of [-1, 1]) { add(box(.026, .018, .002), uyku, sx * .065, 2.5 * KAT, -.13 - .0012, ev); add(box(.029, .0012, .004), beton, sx * .065, 2.5 * KAT - .0098, -.13 - .002, ev); }
  const sizinti = new THREE.PointLight(0xffc890, .004, .14, 2); sizinti.position.set(0, WV.y - YB + .004, -.13 - .012); sizinti.castShadow = false; ev.add(sizinti);   // pencereden sokağa sızan ışık
  const cati = add(new THREE.CylinderGeometry(.001, .2, .08, 4), catiKiremit, 0, 3 * KAT + .04, 0, ev); cati.rotation.y = Math.PI / 4;
  const py = WV.y - YB, pz = -.13;
  for (const sy of [-1, 1]) add(box(PW + .003, .0015, .002), ahsapK, 0, py + sy * (PH / 2 + .00075), pz - .001, ev);
  for (const sx of [-1, 1]) add(box(.0015, PH, .002), ahsapK, sx * (PW / 2 + .00075), py, pz - .001, ev);
  add(box(PW + .006, .0012, .005), beton, 0, py - PH / 2 - .0021, pz - .0025, ev);                    // denizlik
  add(box(KAPI * .62, KAPI, .003), ahsapK, -.07, KAPI / 2, pz - .0015, ev);                          // kapı
  const kl = add(new THREE.SphereGeometry(.0035, 10, 8), dalgaMalzeme({ color: 0x111111, emissive: 0xffb060, emissiveIntensity: 2 }, { taban: 1, cesitlilik: 0 }), -.07 + .014, KAPI * 1.12, pz - .004, ev); kl.castShadow = false;
  // portal camı: ekran-uzayı doku, dış odanın render'ı (doğrusal HDR)
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const camMat = new THREE.ShaderMaterial({ uniforms: { tP: { value: rt.texture }, uRes: { value: new THREE.Vector2(W, H) }, uK: { value: 1 } },
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D tP; uniform vec2 uRes; uniform float uK; void main(){ gl_FragColor = vec4(texture2D(tP, gl_FragCoord.xy / uRes).rgb * uK, 1.0); }', side: THREE.DoubleSide });
  const cam = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), camMat); cam.position.set(0, py, pz - .0006); cam.rotation.y = Math.PI; ev.add(cam);
  ev.scale.setScalar(.0001);

  // --- kamera: [t, konum, hız, bakış] Hermite anahtarları ---
  const B0 = V(-11, YB, .8), YON = V(0, .682, .731).normalize(), D0 = 85, r = .6, L0 = V(-5, YB, -.5);   // L0: ilk karede kadrajın merkezi (kartın ortası)
  const A = B0.clone().addScaledVector(YON, D0), QW = V(-11, 115, 150), iB0 = icten(B0);
  const t1 = Math.log(D0 / 4) / r, TW = 16.1, T = 17.1;
  const KS = [[t1, B0.clone().addScaledVector(YON, 4), YON.clone().multiplyScalar(-r * 4), B0],
    [7.4, V(-11.6, YB + .62, .86), V(.12, -.42, -.3), V(-11.1, YB + .06, .82)],
    [9.2, V(-11.55, YB + .1, .82), V(.22, -.1, -.02), V(-11.0, YB + .03, .8)],
    [10.3, V(-11.25, YB + .034, .8), V(.2, -.01, 0), V(-10.8, YB + .032, .8)],
    [11.9, V(-10.78, YB + .046, .76), V(.1, .006, -.005), V(XW, WV.y, ZF)],                  // ev karşıda: ışığı yanan pencere
    [13.6, V(XW - .015, YB + .063, .8), V(.012, .002, .045), iB0],
    [14.9, V(XW, YB + .066, .885), V(0, 0, .03), iB0],
    [TW, icten(QW), V(0, 0, .015), iB0]];
  const KD = [[TW, QW, V(0, 0, -.015 / s), B0], [T, A, YON.clone().multiplyScalar(-r * D0), B0]];
  function hermit(L, t, kp, kh) { let i = 0; while (i < L.length - 2 && t > L[i + 1][0]) i++;
    const [ta, pa, va, la] = L[i], [tb, pb, vb, lb] = L[i + 1], d = tb - ta, u = Math.min(1, Math.max(0, (t - ta) / d));
    const u2 = u * u, u3 = u2 * u;
    kp.set(0, 0, 0).addScaledVector(pa, 2 * u3 - 3 * u2 + 1).addScaledVector(va, (u3 - 2 * u2 + u) * d).addScaledVector(pb, -2 * u3 + 3 * u2).addScaledVector(vb, (u3 - u2) * d);
    kh.lerpVectors(la, lb, yumusak(u)); }
  const camda = (p) => Math.abs(p.x - WV.x) < PW / 2 && Math.abs(p.y - WV.y) < PH / 2;
  function kamera(t, kp, kh) {   // dönüş: true → kamera dış odada (ışınlandı)
    t = ((t % T) + T) % T;
    if (t < t1) { kp.copy(B0).addScaledVector(YON, D0 * Math.exp(-r * t)); kh.lerpVectors(L0, B0, yumusak(aral(t, .8, t1 - .5))); return false; }
    if (t < TW) { hermit(KS, t, kp, kh); if (t > 14.9 && WV.z - kp.z < .004 && camda(kp)) { disari(kp, kp); disari(kh, kh); return true; } return false; }
    hermit(KD, t, kp, kh); kh.lerpVectors(B0, L0, yumusak(aral(t, TW - .2, T))); return true;
  }
  let tTel = TW; { const a = new THREE.Vector3(), b = new THREE.Vector3(); for (let t = 14.9; t < TW; t += .0005) if (kamera(t, a, b)) { tTel = t; break; } }

  // --- portal render'ı: ciz() içinde, her alt örnekte (titreşim/lens kayması uygulanmış ana kamerayla) ---
  const pc = new THREE.PerspectiveCamera(), qY = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.PI);
  function portal(d) {
    cam.visible = !d.icerde && d.t > 11;
    if (!cam.visible) return;
    disari(camera.position, pc.position); pc.quaternion.copy(camera.quaternion).premultiply(qY);
    pc.fov = camera.fov; pc.aspect = camera.aspect; pc.near = 1; pc.far = 30000;
    if (camera.view && camera.view.enabled) pc.setViewOffset(W, H, camera.view.offsetX, camera.view.offsetY, W, H); else pc.clearViewOffset();
    pc.updateProjectionMatrix(); pc.updateMatrixWorld();
    const e0 = renderer.toneMappingExposure; ortam(pc.position.y - YB, d.t); const e1 = renderer.toneMappingExposure;
    ev.visible = false; renderer.setRenderTarget(rt); renderer.render(scene, pc); renderer.setRenderTarget(null); ev.visible = true;
    ortam(d.h, d.t); camMat.uniforms.uK.value = e1 / e0;
  }
  const m = (t, ic) => ic ? 1 : Math.max(1 - yumusak(aral(t, 2.5, 6)), yumusak(aral(t, 14.6, tTel)));   // 1 = masa/oda hali, 0 = şehir
  const ao = (t, ic) => ic ? (t < tTel ? 0 : yumusak(aral(t, tTel, T))) : 1 - yumusak(aral(t, 14.6, tTel));
  function engel(p) {   // çarpışma kontrolü: evin gövdesi (pencere açıklığı hariç)
    const y = p.y - YB;
    if (Math.abs(p.x - XW) < .132 && p.z > ZF - .002 && p.z < ZF + .262 && y < 3 * KAT + .08 && !(camda(p) && p.z < ZF + .01)) return 'ev';
    return null;
  }
  const W_ = 2 * Math.PI * Math.round(4.5 * T / (2 * Math.PI)) / T;    // fan T sürede tam tur sayısı atar
  console.log(`[sahne] shorts: T=${T} sn, ışınlanma ${tTel.toFixed(3)} sn, ölçek 1/${(1 / s).toFixed(0)}`);
  window.__SH = { T, tTel, kamera };
  return { T, tTel, W: W_, ev, kamera, portal, m, ao, engel };
})();

function ortam(h, t) {   // kamera yüksekliğine bağlı dünya durumu: şehir büyümesi, ışıklar, sis, pozlama
  // yaklaştıkça şehir yükselir (h: kameranın karttan yüksekliği)
  const G = Math.min(1, Math.max(0, (9 - h) / 8.5)); buyut(G);
  window.__kulube.scale.setScalar(Math.max(.0001, yumusak(Math.min(1, Math.max(0, (G - .3) / .4)))));
  const derin = yumusak(Math.min(1, Math.max(0, (30 - h) / 27)));   // 0 masa, 1 sokak
  const sehir = h < 3;
  scene.fog.density = derin * derin * .07;
  const yan = t > TG + 1 ? (Math.sin(t * 4) > .55 ? 1 : .08) : 0; isaretMat.color.setRGB(4 * yan, .25 * yan, .15 * yan);
  lambaIsik.intensity = lerp(9.5, .45, derin * derin); monitorIsik.intensity = 6 * (1 - derin);
  ayIsik.intensity = lerp(.35, .2, derin); gok.intensity = lerp(.25, .08, derin); scene.environmentIntensity = lerp(.12, .04, derin);
  renderer.toneMappingExposure = lerp(1, .8, derin) + .15 * yumusak(aral(t, TG, TG + 1.2));
  if (SH) SH.ev.scale.setScalar(Math.max(.0001, yumusak(Math.min(1, Math.max(0, (G - .3) / .4)))));
  return { derin, sehir };
}
let sonT = -1;
function durumKur(t) {
  if (SH) t = ((t % SH.T) + SH.T) % SH.T;
  const kp = new THREE.Vector3(), kh = new THREE.Vector3();
  const icerde = kameraKur(t, kp, kh) === true;
  camera.position.copy(kp); camera.lookAt(kh);
  const mesafe = kp.distanceTo(kh), h = kp.y - YB;
  camera.near = Math.max(.00005, Math.min(.5, Math.min(mesafe, h * 2) * .0035)); camera.far = h < 1 ? 150 : 3000;
  camera.fov = lerp(38, 52, yumusak(Math.min(1, Math.max(0, (2 - h) / 1.8)))); if (SH) camera.fov = lerp(50, 38, SH.m(t, icerde)); camera.updateProjectionMatrix();

  const { sehir } = ortam(h, t);

  // güç gelir: dalga
  DALGA.uOrigin.value.set(-12.5, -11.3);
  DALGA.uWave.value = t < TG ? -1 : (t - TG) * 7.5;
  sarayIsik.intensity = yumusak(aral(t, TG + 1.6, TG + 3)) * 1.5;
  const t0 = TG + 1.8, ivme = 4.5 / 1.6; let aci = 0;
  if (t > t0) aci = t < t0 + 1.6 ? .5 * ivme * (t - t0) ** 2 : .5 * ivme * 1.6 ** 2 + 4.5 * (t - t0 - 1.6);
  pervane.rotation.y = SH ? -t * SH.W : -aci;

  // parçacıklar
  masaTozu.visible = h > 5; masaTozu.material.opacity = .35 * Math.min(1, Math.max(0, (h - 5) / 8)); masaTozu.userData.guncelle(MOD === 'bolum' ? t % BOLUM_SURE : t, 1.2, SH ? SH.T : 0);
  sehirTozu.visible = h < 4; sehirTozu.material.opacity = (.15 + .5 * yumusak(aral(t, TG + .5, TG + 2))) * Math.min(1, (4 - h) / 2); sehirTozu.userData.guncelle(MOD === 'bolum' ? t % BOLUM_SURE : t, .08, SH ? SH.T : 0);
  const sayac = [0, 0];
  for (const k of kuryeler) {
    const im = kurIm[k.amber ? 1 : 0], i = sayac[k.amber ? 1 : 0]++;
    const basla = TG + Math.hypot(k.y.x1 + 12.5, k.y.z1 + 11.3) / 7.5 + .3;
    if (t < basla) { yerlestir(im, i, 0, -5, 0, 0, 0, 0, 0); continue; }
    const L = Math.hypot(k.y.x2 - k.y.x1, k.y.z2 - k.y.z1), f = ((t - basla) * k.hiz / L * 2 + k.faz) % 1;
    yerlestir(im, i, lerp(k.y.x1, k.y.x2, f), .0075, lerp(k.y.z1, k.y.z2, f), 0, 1, 1, 1);
  }
  kurIm.forEach((m) => { m.instanceMatrix.needsUpdate = true; m.visible = !SH; });

  // Spark
  const sk = aral(t, TG + 2.9, TG + 5.9);
  spark.visible = t > TG + 2.9 && t < TG + 5.95;
  if (spark.visible) {
    const adim = t * 17;
    spark.position.set(lerp(-12.52, -11.25, sk), (.085 + Math.abs(Math.sin(adim)) * .05) * SO + .0072, .855);
    const bakis = Math.exp(-(((t - TG - 3.45) / .35) ** 2));
    spark.rotation.set(0, Math.PI / 2 - bakis * .9, -.12);
    const ez = 1 - .1 * Math.cos(adim * 2); govde.scale.set(.07 / Math.sqrt(ez), .085 * ez, .07 / Math.sqrt(ez));
    bacak[0].rotation.x = Math.sin(adim) * .9; bacak[1].rotation.x = -Math.sin(adim) * .9;
    boncukIsik.intensity = .25; boncuk.position.y = .06 + Math.sin(adim + 1) * .006;
  }

  if (MOD === 'karakter') { spark.visible = false; karakterGuncelle(t); }
  if (MOD === 's00') { spark.visible = false; s00Guncelle(t); }
  if (MOD === 's01') { spark.visible = false; s01Guncelle(t); }
  if (MOD === 's02') { spark.visible = false; s02Guncelle(t); }
  if (MOD === 's03') { spark.visible = false; s03Guncelle(t); }
  if (MOD === 's04') { spark.visible = false; s04Guncelle(t); }
  if (MOD === 's05') { spark.visible = false; s05Guncelle(t); }
  if (MOD === 's06') { spark.visible = false; s06Guncelle(t); }
  if (MOD === 's07') { spark.visible = false; s07Guncelle(t); }
  if (MOD === 's08') { spark.visible = false; s08Guncelle(t); }
  if (SH) { spark.visible = false; oyunculariSifirla(); }
  if (MOD === 'bolum') { spark.visible = false; oyunculariSifirla(); const b = bolumBul(t); b.guncelle(t - b.bas); }
  // son işlem
  let odak = mesafe;
  if (spark.visible) { const sp = spark.getWorldPosition(new THREE.Vector3()); odak = lerp(odak, kp.distanceTo(sp), Math.exp(-(((t - TG - 3.5) / .6) ** 2))); }
  post.bloom.strength = sehir ? .38 : .28; post.bloom.threshold = sehir ? .85 : .95; post.bloom.radius = .45;
  post.gtao.updateGtaoMaterial({ radius: mesafe * .015, thickness: mesafe * .01, distanceExponent: 1.5 });
  let acik = null;
  if (SH) { const m = SH.m(t, icerde); post.bloom.strength = lerp(.38, .28, m); post.bloom.threshold = lerp(.85, .95, m); post.gtao.blendIntensity = .85 * SH.ao(t, icerde); acik = lerp(.00028, .002, m); }
  return { kp, kh, mesafe, odak, sehir, h, icerde, acik, t };
}

// Her kare ORNEK alt kareden: zaman (hareket bulanıklığı, 180° obtüratör), lens diski (gerçek bokeh), alt piksel kaydırma (AA).
const ORNEK = Math.max(1, +(Q.get('ornek') || 16)), PERDE = .25 / 30;
const _sag = new THREE.Vector3(), _ust = new THREE.Vector3(), _yon = new THREE.Vector3(), _odakN = new THREE.Vector3();
function ciz(t) {
  post.basla();
  for (let s = 0; s < ORNEK; s++) {
    const ts = ORNEK > 1 ? t + ((s + .5) / ORNEK - .5) * PERDE : t;
    const d = durumKur(ts);
    _yon.subVectors(d.kh, d.kp).normalize(); _odakN.copy(d.kp).addScaledVector(_yon, d.odak);
    camera.position.copy(d.kp); camera.lookAt(_odakN); camera.updateMatrixWorld();
    if (ORNEK > 1) {
      const A = d.odak * (d.acik ?? (d.sehir ? .00028 : .002)), r = A * Math.sqrt((s + .5) / ORNEK), th = s * 2.39996;
      _sag.setFromMatrixColumn(camera.matrixWorld, 0); _ust.setFromMatrixColumn(camera.matrixWorld, 1);
      camera.position.addScaledVector(_sag, Math.cos(th) * r).addScaledVector(_ust, Math.sin(th) * r);
      camera.lookAt(_odakN); camera.updateMatrixWorld();
      camera.setViewOffset(W, H, halton(s + 1, 2) - .5, halton(s + 1, 3) - .5, W, H);
    }
    if (SH) SH.portal(d);
    post.ornek(1 / ORNEK);
  }
  camera.clearViewOffset();
  post.bitir(t);
  sonT = t;
}
const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
window.SAHNE = {
  gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'bilinmiyor',
  ciz: async (t) => { ciz(t); await new Promise((r) => requestAnimationFrame(() => r())); return sonT; },
  yuklendi: false,
};
ciz(0); ciz(10); ciz(16); // shader'ları önceden derle
if (Q.get('kontrol')) kameraKontrol((t, kp, kh) => kameraKur(t, kp, kh), 0, MOD === 'bolum' ? BOLUM_SURE : ({ s00: 25, s01: 50, s02: 36, s03: 50, s04: 54, s05: 25, s06: 45, s07: 20, s08: 30, shorts: SH ? SH.tTel : 0 }[MOD] || 18.5), MOD);
window.SAHNE.yuklendi = true;
console.log('[sahne] hazır · yerleşemeyen parça: ' + yerlesmeyen + ' / yerleşen: ' + buyuyen.length);

// ---------- CANLI ÖNİZLEME (?canli=1): gerçek zamanlı oynatma, zaman çubuğu, sahne seçici. Render almadan önce bakmak için. ----------
if (Q.get('canli')) {
  const SURELER = { bolum: BOLUM_SURE, ana: 18.5, s00: 25, s01: 50, s02: 36, s03: 50, s04: 54, s05: 25, s06: 45, s07: 20, s08: 30, karakter: 8, shorts: SH ? SH.T : 17.1 };
  const sure = SURELER[MOD] || 20;
  Object.assign(renderer.domElement.style, { width: '100vw', height: 'auto', maxHeight: 'calc(100vh - 64px)', objectFit: 'contain', margin: '0 auto' });
  document.body.style.background = '#000';
  const ui = document.createElement('div');
  ui.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:56px;display:flex;gap:12px;align-items:center;padding:0 16px;background:#111a;color:#eee;font:14px system-ui;backdrop-filter:blur(6px)';
  ui.innerHTML = `<select id="m">${Object.keys(SURELER).map((k) => `<option ${k === MOD ? 'selected' : ''}>${k}</option>`).join('')}</select>
    <button id="p" style="min-width:72px">⏸ Durdur</button><input id="r" type="range" min="0" max="${sure}" step="0.01" value="0" style="flex:1">
    <span id="z" style="min-width:110px;font-variant-numeric:tabular-nums"></span>
    <select id="h"><option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select>`;
  document.body.appendChild(ui);
  const $ = (id) => ui.querySelector('#' + id);
  let t = +(Q.get('t') || 0), oynat = true, son = performance.now(), hiz = 1;
  $('m').onchange = (e) => { const q = new URLSearchParams(location.search); q.set('mod', e.target.value); q.delete('t'); location.search = q; };
  $('p').onclick = () => { oynat = !oynat; $('p').textContent = oynat ? '⏸ Durdur' : '▶ Oynat'; };
  $('r').oninput = (e) => { t = +e.target.value; };
  $('h').onchange = (e) => { hiz = +e.target.value; };
  addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); $('p').click(); } if (e.code === 'ArrowRight') t = Math.min(sure, t + 1); if (e.code === 'ArrowLeft') t = Math.max(0, t - 1); });
  const dongu = (now) => { if (oynat) { t += (now - son) / 1000 * hiz; if (t > sure) t = 0; } son = now;
    ciz(t); $('r').value = t; $('z').textContent = `${MOD === 'bolum' ? bolumBul(t).ad : MOD} · ${t.toFixed(1)} / ${sure.toFixed(0)} sn`; requestAnimationFrame(dongu); };
  requestAnimationFrame(dongu);
}
