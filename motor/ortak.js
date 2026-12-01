// The System — ortak Three.js yardımcıları (deterministik, harici asset yok).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

// ---------- zaman ve rastgelelik ----------
export function tohum(s) { return () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const sat = (x) => Math.min(1, Math.max(0, x));
export const aral = (t, a, b) => sat((t - a) / (b - a));
export const yumusak = (x) => x * x * (3 - 2 * x);
export const yumusak2 = (x) => x * x * x * (x * (x * 6 - 15) + 10);
export const lerp = (a, b, k) => a + (b - a) * k;

// ---------- canvas dokuları ----------
export function tuval(w, h, ciz) { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); return c; }
export function doku(c, { renk = true, tekrar = null, aniz = 8 } = {}) {
  const t = new THREE.CanvasTexture(c); if (renk) t.colorSpace = THREE.SRGBColorSpace;
  if (tekrar) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...tekrar); }
  t.anisotropy = aniz; return t;
}
export function yumusakNokta() {
  return doku(tuval(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }));
}

// ---------- "ışık dalgası" malzemesi ----------
// Ortak uniform'lar: dalga merkezi (dünya xz), yarıçap. Malzemenin emissive'i dalga geçince yanar, cephede parlar.
export const DALGA = { uOrigin: { value: new THREE.Vector2() }, uWave: { value: -1 }, uFlash: { value: 1.4 }, uTitre: { value: 0 }, uZaman: { value: 0 }, uGuc: { value: 1 } };   // uGuc: 0 → bütün şehir ışıkları söner   // uTitre: voltaj dalgalanmasında ışıklar kesik kesik
export function dalgaMalzeme(param, { taban = 1.0, cesitlilik = 0.5, kenar = false } = {}) {
  const m = new THREE.MeshStandardMaterial(param);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, DALGA, { uBase: { value: taban }, uVar: { value: cesitlilik } });
    if (kenar) s.defines = Object.assign(s.defines || {}, { KENAR: '' });
    s.vertexShader = 'varying vec3 vWp; varying vec2 vUv2;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vUv2 = uv;
      #ifdef USE_INSTANCING
        vWp = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
      #else
        vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
      #endif`);
    s.fragmentShader = 'varying vec3 vWp; varying vec2 vUv2;\nuniform vec2 uOrigin; uniform float uWave; uniform float uFlash; uniform float uBase; uniform float uVar; uniform float uTitre; uniform float uZaman; uniform float uGuc;\n' +
      s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        float d = distance(vWp.xz, uOrigin);
        float lit = smoothstep(uWave, uWave - 1.2, d) * step(0.0, uWave);
        float front = exp(-pow((d - uWave) / 0.55, 2.0)) * step(0.0, uWave);
        float h = fract(sin(dot(floor(vWp.xz * 2.0), vec2(12.9898, 78.233))) * 43758.5453);
        float desen = 1.0;
        #ifdef KENAR
          float yv = abs(vUv2.y - 0.5);
          desen = smoothstep(0.30, 0.42, yv) * (1.0 - smoothstep(0.47, 0.5, yv)) + 0.35 * step(yv, 0.03) * step(0.5, fract(vUv2.x * 40.0));
          desen = max(desen, 0.02);
        #endif
        float fl = fract(sin(dot(floor(vWp.xz * 3.0), vec2(7.13, 3.71)) + floor(uZaman * 11.0) * 1.37) * 43758.5);
        totalEmissiveRadiance *= (lit * uBase * (1.0 - uVar + uVar * h) + front * uFlash) * desen * (1.0 - uTitre * step(0.55, fl) * 0.85) * uGuc;
      }`);
  };
  return m;
}

// ---------- son işlem ----------
const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.35 }, uGrain: { value: 0.035 }, uFade: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uFade; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime*7.13) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec2 q = vUv - 0.5; float v = 1.0 - uVig * dot(q, q) * 2.2;
      c *= v;
      c = mix(c, c * vec3(1.03, 1.0, 0.95), 0.6);            // hafif sıcak renk
      c += (h(vUv * 1000.0) - 0.5) * uGrain;
      gl_FragColor = vec4(c * uFade, 1.0);
    }`,
};

export function sonIslem(renderer, scene, camera, W, H) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const c = new EffectComposer(renderer, rt); c.setSize(W, H);
  c.addPass(new RenderPass(scene, camera));
  const bokeh = new BokehPass(scene, camera, { focus: 50, aperture: 0.0001, maxblur: 0.008 }); c.addPass(bokeh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.55, 0.55, 0.85); c.addPass(bloom);
  c.addPass(new OutputPass());
  const grade = new ShaderPass(GradeShader); c.addPass(grade);
  return { composer: c, bokeh, bloom, grade };
}

// ---------- Seviye 2: birikimli render (AA + hareket bulanıklığı + gerçek lens bokeh) + GTAO ----------
export function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }

// Parlaklıktan (yükseklik) kabartma haritası üretir. canvas: kaynak, guc: eğim çarpanı, olcek: çözünürlük oranı.
export function normalHaritasi(kaynak, guc = 2, olcek = 1, tekrar = null) {
  const w = Math.max(4, Math.round(kaynak.width * olcek)), h = Math.max(4, Math.round(kaynak.height * olcek));
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.drawImage(kaynak, 0, 0, w, h); const im = x.getImageData(0, 0, w, h), d = im.data;
  const L = new Float32Array(w * h); for (let i = 0; i < w * h; i++) L[i] = (d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114) / 255;
  const o = x.createImageData(w, h), od = o.data;
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
    const xm = (xx - 1 + w) % w, xp = (xx + 1) % w, ym = (yy - 1 + h) % h, yp = (yy + 1) % h;
    let nx = -(L[yy * w + xp] - L[yy * w + xm]) * guc, ny = (L[yp * w + xx] - L[ym * w + xx]) * guc, nz = 1;
    const n = Math.hypot(nx, ny, nz); nx /= n; ny /= n; nz /= n; const k = (yy * w + xx) * 4;
    od[k] = (nx * .5 + .5) * 255; od[k + 1] = (ny * .5 + .5) * 255; od[k + 2] = (nz * .5 + .5) * 255; od[k + 3] = 255;
  }
  x.putImageData(o, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8;
  if (tekrar) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...tekrar); }
  return t;
}

export function sonIslemBirikimli(renderer, scene, camera, W, H) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const c = new EffectComposer(renderer, rt); c.setSize(W, H); c.renderToScreen = false;
  c.addPass(new RenderPass(scene, camera));
  const gtao = new GTAOPass(scene, camera, W, H); gtao.blendIntensity = .85; c.addPass(gtao);
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), .35, .45, .9); c.addPass(bloom);
  c.addPass(new OutputPass());
  const birikim = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType });
  const topla = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uW: { value: 1 } }, vertexShader: GradeShader.vertexShader,
    fragmentShader: 'uniform sampler2D tDiffuse; uniform float uW; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb * uW, 1.0); }',
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    depthTest: false, depthWrite: false }));
  const grade = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(GradeShader.uniforms), vertexShader: GradeShader.vertexShader, fragmentShader: GradeShader.fragmentShader }));
  return {
    composer: c, gtao, bloom,
    basla() { renderer.setRenderTarget(birikim); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.setRenderTarget(null); },
    ornek(w) {
      c.render();
      topla.material.uniforms.tDiffuse.value = c.readBuffer.texture; topla.material.uniforms.uW.value = w;
      const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(birikim); topla.render(renderer); renderer.autoClear = ac;
      renderer.setRenderTarget(null);
    },
    bitir(t) { grade.material.uniforms.tDiffuse.value = birikim.texture; grade.material.uniforms.uTime.value = t; renderer.setRenderTarget(null); grade.render(renderer); },
  };
}
