// The System — kare kare kayıt aracı (sistem profili).
// Sahne sayfası window.SAHNE = { hazir: Promise, ciz(t) } sağlar. Zaman kare numarasından gelir (deterministik).
// Kullanım:
//   video : node motor/kayit.mjs --sahne <html> --sure 14 --fps 30 --cikti <mp4>
//   kareler: node motor/kayit.mjs --sahne <html> --kareler 1,4.5,9 --dizin tmp/claude_system_kareler
// Kareler diske biriktirilmez; doğrudan ffmpeg'e akar. Sunucu yalnızca 127.0.0.1.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (ad, vars) => { const i = process.argv.indexOf("--" + ad); return i > 0 ? process.argv[i + 1] : vars; };
const sahne = arg("sahne"); if (!sahne) throw new Error("--sahne gerekli");
const W = +arg("w", 1920), H = +arg("h", 1080), fps = +arg("fps", 30), sure = +arg("sure", 14);
const ornek = +arg("ornek", 16);
const baslangic = +arg("bas", 0);   // bölümün ortasından kayıt için başlangıç saniyesi
const kareler = arg("kareler"), dizin = arg("dizin", "tmp/claude_system_kareler"), cikti = arg("cikti");

function chromeBul() {
  const adaylar = [process.env.CHROME_YOLU, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Google\\Chrome\\Application\\chrome.exe")];
  const b = adaylar.find((p) => p && fs.existsSync(p)); if (!b) throw new Error("Chrome bulunamadı"); return b;
}

const TUR = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".wav": "audio/wav" };
const sunucu = http.createServer((q, r) => {
  const yol = path.normalize(path.join(KOK, decodeURIComponent(q.url.split("?")[0])));
  if (!yol.startsWith(KOK) || !fs.existsSync(yol) || fs.statSync(yol).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TUR[path.extname(yol)] || "application/octet-stream" }); fs.createReadStream(yol).pipe(r);
});
await new Promise((ok) => sunucu.listen(0, "127.0.0.1", ok));
const url = `http://127.0.0.1:${sunucu.address().port}/${sahne.replace(/\\/g, "/")}?w=${W}&h=${H}&ornek=${ornek}${arg("q") ? "&" + arg("q") : ""}`;

const tarayici = await puppeteer.launch({ executablePath: chromeBul(), headless: true,
  args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--hide-scrollbars", "--mute-audio", "--no-first-run", "--no-default-browser-check"] });
const sayfa = await tarayici.newPage();
sayfa.on("console", (m) => { if (m.type() === "error" || m.text().startsWith("[sahne]")) console.log(m.text()); });
sayfa.on("pageerror", (e) => { console.log("SAYFA HATASI:", e.stack || e.message); process.exitCode = 1; tarayici.close().then(() => process.exit(1)); });
await sayfa.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
await sayfa.goto(url, { waitUntil: "load" });
await sayfa.waitForFunction("window.SAHNE && window.SAHNE.yuklendi === true", { timeout: 600000 });
console.log("GPU:", await sayfa.evaluate(() => window.SAHNE.gpu));

const ciz = (t) => sayfa.evaluate((t) => window.SAHNE.ciz(t), t);
const bas = Date.now();
try {
  if (kareler) {
    fs.mkdirSync(path.join(KOK, dizin), { recursive: true });
    for (const t of kareler.split(",").map(Number)) {
      await ciz(t);
      const dosya = path.join(KOK, dizin, `kare_${t.toFixed(2).replace(".", "_")}.jpg`);
      await sayfa.screenshot({ path: dosya, type: "jpeg", quality: 92 });
      console.log("kare", t, "→", path.relative(KOK, dosya));
    }
  } else {
    if (!cikti) throw new Error("--cikti gerekli");
    fs.mkdirSync(path.dirname(path.join(KOK, cikti)), { recursive: true });
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
      "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-shortest",
      "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", path.join(KOK, cikti)],
      { stdio: ["pipe", "inherit", "inherit"] });
    const bitti = new Promise((ok, hata) => ff.on("close", (c) => (c === 0 ? ok() : hata(new Error("ffmpeg hata " + c)))));
    const N = Math.round(sure * fps);
    for (let i = 0; i < N; i++) {
      await ciz(baslangic + i / fps);
      const buf = await sayfa.screenshot({ type: "jpeg", quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      if (i % 30 === 0) console.log(`kare ${i}/${N} · ${((Date.now() - bas) / 1000).toFixed(0)} sn`);
    }
    ff.stdin.end(); await bitti;
    console.log("bitti:", cikti);
  }
} finally {
  console.log(`süre: ${((Date.now() - bas) / 1000).toFixed(1)} sn`);
  await tarayici.close(); sunucu.close();
}
