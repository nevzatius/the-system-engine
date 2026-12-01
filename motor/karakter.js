// The System — kodla modellenmiş, ifadeli karakterler. Birim: karakter boyu ≈ 1 (ayak y=0, yüz +z).
// Sahneye konurken group.scale = SAKIN. İfade: ifadeUygula(rig, { bak:[x,y], kapak, kapakEgim, kas:[sol,sag], agiz, ... }).
import * as THREE from 'three';

const M = (p) => new THREE.MeshStandardMaterial(p);
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }

// gövde malzemesine kenar parıltısı (rim) ekler — karakterler karanlık sokakta okunur kalır
function rimli(mat, renk, guc) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uRim = { value: new THREE.Color(renk).multiplyScalar(guc) };
    s.fragmentShader = 'uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance += uRim * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);');
  };
  return mat;
}
function lathe(fonk, n = 28, seg = 48) { const p = []; for (let i = 0; i <= n; i++) { const u = i / n; const [r, y] = fonk(u); p.push(new THREE.Vector2(Math.max(r, 0.0001), y)); } return new THREE.LatheGeometry(p, seg); }

// Göz: sklera + bebek grubu (iris, gözbebeği, parlama) + üst kapak. Kapak gövde rengindedir.
function goz(parent, x, y, z, r, irisRenk, kapakMat, olcekZ = .7) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const sk = mesh(new THREE.SphereGeometry(r, 32, 24), M({ color: 0xf4f6f8, roughness: .25 }), 0, 0, 0, g); sk.scale.set(1, 1.15, olcekZ);
  const bebek = new THREE.Group(); g.add(bebek);
  const iris = mesh(new THREE.SphereGeometry(r * .55, 24, 16), M({ color: irisRenk, roughness: .3 }), 0, 0, r * olcekZ * .78, bebek); iris.scale.set(1, 1.15, .35);
  mesh(new THREE.SphereGeometry(r * .32, 16, 12), M({ color: 0x050608, roughness: .1 }), 0, 0, r * olcekZ * .86, bebek).scale.set(1, 1.15, .3);
  const hl = mesh(new THREE.SphereGeometry(r * .11, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), r * .2, r * .3, r * olcekZ * .95, bebek); hl.castShadow = false;
  const kapak = mesh(new THREE.SphereGeometry(r * 1.07, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), kapakMat, 0, 0, 0, g); kapak.scale.set(1, 1.15, olcekZ * 1.02);
  kapak.material.side = THREE.DoubleSide;
  return { g, bebek, kapak, r };
}

export function sparkYap() {
  const kok = new THREE.Group(), govdeG = new THREE.Group(); kok.add(govdeG);
  const deri = rimli(new THREE.MeshPhysicalMaterial({ color: 0x3cc8e8, roughness: .38, clearcoat: .8, clearcoatRoughness: .25, emissive: 0x0b5a70, emissiveIntensity: .7 }), 0x8ff4ff, 1.4);
  const lacivert = M({ color: 0x1b2440, roughness: .55 });
  const govde = mesh(lathe((u) => [.31 * Math.pow(Math.sin(Math.PI * Math.min(.999, u)), .7) * (1 - .12 * u), .12 + u * .7]), deri, 0, 0, 0, govdeG);
  // atkı (turuncu) — kuryenin imzası
  const atki = mesh(new THREE.TorusGeometry(.272, .026, 12, 40), M({ color: 0xff7a2a, roughness: .75 }), 0, .34, 0, govdeG); atki.rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(.07, .18, .03), atki.material, .12, .24, -.27, govdeG).rotation.z = .25;
  // gözler, kaşlar, ağız
  const gozler = [-1, 1].map((sx) => goz(govdeG, sx * .115, .57, .2, .1, 0x1a6fa0, deri));
  const kaslar = [-1, 1].map((sx) => { const k = mesh(new THREE.CapsuleGeometry(.017, .09, 4, 8), lacivert, sx * .12, .7, .125, govdeG); k.rotation.z = Math.PI / 2; return k; });
  const agiz = mesh(new THREE.TorusGeometry(.05, .011, 8, 20, Math.PI), M({ color: 0x0c2a35, roughness: .5 }), 0, .43, .285, govdeG); agiz.rotation.z = Math.PI;
  // şimşek perçem (kimliği)
  const sekil = new THREE.Shape([[0, 0], [.07, .1], [.03, .1], [.09, .22], [-.01, .09], [.03, .09], [-.03, 0]].map(([a, b]) => new THREE.Vector2(a, b)));
  const percem = mesh(new THREE.ExtrudeGeometry(sekil, { depth: .025, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc8fbff).multiplyScalar(2.2) }), -.02, .78, -.01, govdeG); percem.castShadow = false;
  // kollar (omuzdan dönen gruplar), bacaklar, ayaklar
  const kol = [-1, 1].map((sx) => { const o = new THREE.Group(); o.position.set(sx * .27, .44, 0); govdeG.add(o);
    mesh(new THREE.CapsuleGeometry(.033, .12, 4, 8), deri, 0, -.09, 0, o); mesh(new THREE.SphereGeometry(.055, 16, 12), lacivert, 0, -.18, 0, o); o.rotation.z = sx * .25; return o; });
  const bacak = [-1, 1].map((sx) => { const b = new THREE.Group(); b.position.set(sx * .1, .13, 0); kok.add(b);
    mesh(new THREE.CapsuleGeometry(.04, .05, 4, 8), deri, 0, -.04, 0, b); const a = mesh(new THREE.SphereGeometry(.072, 16, 12), lacivert, 0, -.1, .03, b); a.scale.set(1, .55, 1.4); return b; });
  // sırt çantası: enerji boncuğu
  const kosum = mesh(new THREE.TorusGeometry(.1, .015, 8, 24), lacivert, 0, .45, -.3, govdeG);
  const boncuk = mesh(new THREE.SphereGeometry(.085, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9ff6ff).multiplyScalar(3) }), 0, .45, -.31, govdeG); boncuk.castShadow = false;
  const isik = new THREE.PointLight(0x6fe8ff, .9, 8, 2); isik.position.set(0, .45, -.35); govdeG.add(isik);
  return { kok, govdeG, govde, gozler, kaslar, agiz, kol, bacak, percem, boncuk, isik, tur: 'spark' };
}

export function bekciYap() {
  const kok = new THREE.Group(), govdeG = new THREE.Group(); kok.add(govdeG);
  const deri = rimli(M({ color: 0x8c8474, roughness: .82, metalness: .25 }), 0xffd9a0, .5);
  const beyaz = M({ color: 0xeeeae2, roughness: .9 }), koyu = M({ color: 0x2c261f, roughness: .7 }), altin = M({ color: 0xc8a24a, roughness: .3, metalness: 1 });
  const EG = (y) => y > .45 ? .32 * (y - .45) ** 2 : 0;   // kambur: üst gövde öne eğilir
  const geo = lathe((u) => { const y = .1 + u * .95; return [.36 * Math.pow(Math.sin(Math.PI * (.08 + .92 * Math.min(.999, u))), .55) * (1 - .32 * u), y]; });
  const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + EG(pos.getY(i))); geo.computeVertexNormals();
  const govde = mesh(geo, deri, 0, 0, 0, govdeG);
  const yz = (y) => EG(y);
  const gozler = [-1, 1].map((sx) => goz(govdeG, sx * .095, .8, .2 + yz(.8), .075, 0x6b4a2a, deri, .75));
  // gür beyaz kaşlar, sarkık bıyık, yuvarlak altın gözlük, kasket
  const kaslar = [-1, 1].map((sx) => { const k = new THREE.Group(); k.position.set(sx * .1, .9, .15 + yz(.9)); govdeG.add(k);
    for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(.03 - i * .003, 10, 8), beyaz, sx * (i * .025 - .035), i * .006, 0, k); return k; });
  const biyik = [-1, 1].map((sx) => { const b = mesh(new THREE.CapsuleGeometry(.028, .1, 4, 10), beyaz, sx * .06, .69, .28 + yz(.69), govdeG); b.rotation.z = sx * 1.15; return b; });
  for (const sx of [-1, 1]) { const c = mesh(new THREE.TorusGeometry(.085, .008, 8, 32), altin, sx * .095, .8, .265 + yz(.8), govdeG); c.castShadow = false; }
  mesh(new THREE.CapsuleGeometry(.006, .04, 4, 6), altin, 0, .81, .27 + yz(.8), govdeG).rotation.z = Math.PI / 2;
  const sapka = new THREE.Group(); sapka.position.set(0, 1.0, .02 + yz(1.0)); sapka.rotation.x = .25; govdeG.add(sapka);
  mesh(new THREE.CylinderGeometry(.2, .22, .08, 32), M({ color: 0x4a3626, roughness: .9 }), 0, 0, 0, sapka);
  const siper = mesh(new THREE.CylinderGeometry(.16, .16, .015, 32, 1, false, -Math.PI / 2, Math.PI), koyu, 0, -.03, .12, sapka); siper.scale.set(1, 1, .7);
  // kollar (sağ kol bez tutar), bacaklar, sırtta fener
  const kol = [-1, 1].map((sx) => { const o = new THREE.Group(); o.position.set(sx * .3, .62, .05); govdeG.add(o);
    mesh(new THREE.CapsuleGeometry(.04, .26, 4, 8), deri, 0, -.16, 0, o); mesh(new THREE.SphereGeometry(.06, 14, 10), deri, 0, -.32, 0, o); o.rotation.z = sx * .15; return o; });
  const bez = mesh(new THREE.PlaneGeometry(.14, .12), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 1, side: THREE.DoubleSide }), 0, -.37, .04, kol[1]); bez.rotation.x = -.4;
  const bacak = [-1, 1].map((sx) => { const b = new THREE.Group(); b.position.set(sx * .13, .1, 0); kok.add(b);
    mesh(new THREE.CapsuleGeometry(.05, .04, 4, 8), deri, 0, -.03, 0, b); const a = mesh(new THREE.SphereGeometry(.085, 16, 12), koyu, 0, -.08, .04, b); a.scale.set(1, .5, 1.5); return b; });
  const fener = new THREE.Group(); fener.position.set(0, .82, -.3); govdeG.add(fener);
  mesh(new THREE.CapsuleGeometry(.008, .1, 4, 6), koyu, 0, .08, 0, fener);
  mesh(new THREE.BoxGeometry(.1, .13, .1), M({ color: 0x2a2a2a, roughness: .4, metalness: .7, transparent: true, opacity: .55 }), 0, -.02, 0, fener);
  mesh(new THREE.SphereGeometry(.035, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc070).multiplyScalar(3) }), 0, -.02, 0, fener).castShadow = false;
  const isik = new THREE.PointLight(0xffb060, .7, 6, 2); isik.position.set(0, -.02, -.02); fener.add(isik);
  return { kok, govdeG, govde, gozler, kaslar, biyik, kol, bacak, fener, isik, bez, tur: 'bekci' };
}

// ---------- ifade ----------
// bak: [-1..1, -1..1] göz yönü · kapak: 0 açık, 1 kapalı · kapakEgim: + kızgın, − üzgün · kas: [-1..1] (+ yukarı) · agiz: -1 somurtma … +1 gülümseme
export function ifadeUygula(r, e = {}) {
  const [bx, by] = e.bak || [0, 0], kapak = e.kapak ?? (r.tur === 'bekci' ? .45 : .12), egim = e.kapakEgim || 0;
  for (const [i, g] of r.gozler.entries()) {
    g.bebek.rotation.set(-by * .45, bx * .55, 0);
    g.kapak.rotation.set(-1.0 + kapak * (Math.PI / 2 + .95), 0, (i ? -1 : 1) * egim * .35);
  }
  const kas = e.kas || [0, 0];
  r.kaslar.forEach((k, i) => { const sx = i ? 1 : -1; k.position.y = (r.tur === 'bekci' ? .9 : .7) + kas[i] * .03; k.rotation.z = (r.tur === 'bekci' ? 0 : Math.PI / 2) + sx * (egim * .35 - kas[i] * .15); });
  if (r.agiz) { const a = e.agiz ?? .3; r.agiz.scale.set(1, Math.abs(a) < .05 ? .15 : Math.abs(a), 1); r.agiz.rotation.z = a >= 0 ? Math.PI : 0; r.agiz.position.y = a >= 0 ? .43 : .4; }
  if (r.biyik) { const a = e.agiz ?? 0; r.biyik.forEach((b, i) => { b.rotation.z = (i ? 1 : -1) * (1.15 - a * .35); }); }
}
// nefes + duruş: nefes 0..1 faz, egil: öne eğilme (rad), don: gövde yönü (rad)
export function durus(r, t, { egil = 0, don = 0, zipla = 0, nefesHiz = 1.4 } = {}) {
  const n = Math.sin(t * nefesHiz * Math.PI);
  r.govdeG.scale.set(1 - n * .012, 1 + n * .02, 1 - n * .012);
  r.govdeG.rotation.set(egil, 0, 0); r.kok.rotation.y = don;
  r.kok.position.y = zipla;
}
// göz kırpma: verilen zamanlarda 0,16 sn'lik kırpma → kapak ek değeri
export function kirp(t, anlar) { let k = 0; for (const a of anlar) { const d = (t - a) / .16; if (d > 0 && d < 1) k = Math.max(k, Math.sin(d * Math.PI)); } return k; }

// ---------- sahibin eli (birim: cm, gerçek boy). Bilek orijinde, parmaklar −z yönünde, önkol +z yönünde ----------
export function elYap() {
  const kok = new THREE.Group();
  const ten = rimli(new THREE.MeshPhysicalMaterial({ color: 0x9a6a52, roughness: .55, sheen: .4, sheenColor: new THREE.Color(0xffc0a0), clearcoat: .1 }), 0xffc890, .35);
  const avuc = mesh(new THREE.CapsuleGeometry(3.1, 3.6, 8, 24), ten, 0, 0, -4.4, kok); avuc.rotation.x = Math.PI / 2; avuc.scale.set(1.35, 1, .42);
  const parmak = [];
  const ayar = [[-3.2, 6.0, .72], [-1.05, 7.4, .8], [1.05, 7.9, .82], [3.1, 7.3, .8]];   // [x, boy, yarıçap] serçe → işaret
  for (const [x, boy, r] of ayar) {
    let ust = new THREE.Group(); ust.position.set(x, 0, -8.6); kok.add(ust); const zincir = [ust];
    for (const [i, oran] of [.45, .31, .24].entries()) {
      const L = boy * oran; mesh(new THREE.CapsuleGeometry(r * (1 - i * .08), L, 6, 12), ten, 0, 0, -L / 2, ust).rotation.x = Math.PI / 2;
      if (i < 2) { const alt = new THREE.Group(); alt.position.set(0, 0, -L); ust.add(alt); ust = alt; zincir.push(alt); }
    }
    parmak.push(zincir);
  }
  const bas = new THREE.Group(); bas.position.set(4.2, -.4, -3.6); bas.rotation.set(0, -.7, -.3); kok.add(bas);
  mesh(new THREE.CapsuleGeometry(.95, 3.2, 6, 12), ten, 0, 0, -1.8, bas).rotation.x = Math.PI / 2;
  const bas2 = new THREE.Group(); bas2.position.set(0, 0, -3.6); bas.add(bas2); mesh(new THREE.CapsuleGeometry(.85, 2.4, 6, 12), ten, 0, 0, -1.3, bas2).rotation.x = Math.PI / 2;
  const onkol = mesh(new THREE.CylinderGeometry(3.0, 3.7, 34, 24), ten, 0, .3, 17, kok); onkol.rotation.x = Math.PI / 2;
  const kol = mesh(new THREE.CylinderGeometry(4.3, 4.6, 26, 24), M({ color: 0x1f2430, roughness: .9 }), 0, .6, 40, kok); kol.rotation.x = Math.PI / 2;   // kazak kolu
  return { kok, parmak, bas: [bas, bas2] };
}
// kıvrım: 0 düz … 1 yumruk
export function elPoz(el, kivrim = .25, yayilma = 0) {
  el.parmak.forEach((z, i) => { z.forEach((g, j) => { g.rotation.x = -kivrim * (j === 0 ? .5 : .75); if (j === 0) g.rotation.y = (i - 1.5) * yayilma * .08; }); });
  el.bas[1].rotation.x = -kivrim * .4;
}

// koşu döngüsü: faz (rad, adım ilerledikçe artar), siddet 0 duruş … 1 tam koşu. Döner: zıplama (birim)
export function kos(r, faz, siddet = 1) {
  const s = Math.sin(faz);
  r.bacak[0].rotation.x = s * .95 * siddet; r.bacak[1].rotation.x = -s * .95 * siddet;
  r.kol[0].rotation.set(-s * .9 * siddet, 0, -.25 - .15 * siddet); r.kol[1].rotation.set(s * .9 * siddet, 0, .25 + .15 * siddet);
  r.govdeG.rotation.x = .22 * siddet; r.govdeG.rotation.z = Math.sin(faz * .5) * .06 * siddet;
  const ez = 1 - .08 * Math.cos(faz * 2) * siddet; r.govdeG.scale.set(1 / Math.sqrt(ez), ez, 1 / Math.sqrt(ez));
  return Math.abs(Math.cos(faz)) * .09 * siddet;
}
