// The System — canlı önizleme sunucusu. Yalnızca 127.0.0.1. Kullanım: node motor/onizle.mjs
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TUR = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg" };
const PORT = +(process.env.PORT || 5173);
http.createServer((q, r) => {
  const yol = path.normalize(path.join(KOK, decodeURIComponent(q.url.split("?")[0])));
  if (!yol.startsWith(KOK) || !fs.existsSync(yol) || fs.statSync(yol).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "Content-Type": TUR[path.extname(yol)] || "application/octet-stream", "Cache-Control": "no-store" }); fs.createReadStream(yol).pipe(r);
}).listen(PORT, "127.0.0.1", () => console.log(`Önizleme: http://127.0.0.1:${PORT}/bolumler/ep01_motherboard/index.html?canli=1&ornek=1&w=1280&h=720&mod=s02`));
