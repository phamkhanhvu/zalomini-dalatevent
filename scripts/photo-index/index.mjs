// Quét một thư mục Google Drive (chia sẻ "ai có link đều xem được"), ghi "dấu khuôn mặt" của mọi ảnh
// vào data/photos/<id>.json và cập nhật data/photos/index.json. Không lưu ảnh, chỉ lưu dãy số.
// Chạy: node index.mjs --id le-hoi-x --title "..." --date 2026-12-20 --folder <link thư mục> [--place "..."]
//   hoặc thử với ảnh trên máy: --local <thư mục ảnh>
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const arg = (k, d = "") => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(import.meta.dirname, "../..");
// --out: data/photos (DalatEvent) hoặc data/photos-hiephoi (trang Hiệp hội Hoa)
const OUT_NAME = arg("out", "photos");
if (!["photos", "photos-hiephoi"].includes(OUT_NAME)) throw new Error("--out phải là photos hoặc photos-hiephoi");
const OUT = path.join(ROOT, "data", OUT_NAME);
const id = arg("id");
if (!/^[a-z0-9-]{3,60}$/.test(id)) throw new Error("--id phải là chữ thường không dấu, số, gạch nối");
const folderUrl = arg("folder");
const local = arg("local");
const folderId = (folderUrl.match(/folders\/([\w-]+)/) || folderUrl.match(/[?&]id=([\w-]+)/) || [])[1];
if (!local && !folderId) throw new Error("--folder phải là link thư mục Google Drive");

const SCALE = 400;
const enc = (d) => Buffer.from(Int8Array.from(d, (x) => Math.max(-127, Math.min(127, Math.round(x * SCALE)))).buffer).toString("base64");
const IMG = /\.(jpe?g|png|webp|heic|heif)$/i;

async function listDrive(fid, depth = 0, seen = new Set()) {
  if (seen.has(fid) || depth > 3) return [];
  seen.add(fid);
  const html = await (await fetch("https://drive.google.com/embeddedfolderview?id=" + fid)).text();
  const out = [];
  const re = /<a href="https:\/\/drive\.google\.com\/(file\/d|drive\/folders)\/([\w-]+)[^"]*"[^>]*>[\s\S]*?<div class="flip-entry-title">([^<]*)<\/div>/g;
  let m;
  while ((m = re.exec(html))) {
    const name = m[3].replace(/&amp;/g, "&").trim();
    if (m[1] === "drive/folders") out.push(...(await listDrive(m[2], depth + 1, seen)));
    else if (IMG.test(name) || !/\.\w{2,5}$/.test(name)) out.push({ id: m[2], n: name });
  }
  if (!depth && !out.length) throw new Error("Không đọc được thư mục. Kiểm tra thư mục đã chia sẻ 'Bất kỳ ai có đường liên kết'.");
  return out;
}

async function getImage(f) {
  if (local) return fs.readFileSync(path.join(local, f.n));
  for (let i = 0; i < 3; i++) {
    const r = await fetch(`https://drive.google.com/thumbnail?id=${f.id}&sz=w1600`);
    if (r.ok && (r.headers.get("content-type") || "").startsWith("image/")) return Buffer.from(await r.arrayBuffer());
    await new Promise((s) => setTimeout(s, 1500 * (i + 1)));
  }
  return null;
}

const files = local ? fs.readdirSync(local).filter((n) => IMG.test(n)).sort().map((n) => ({ id: n, n })) : await listDrive(folderId);
console.log(`Tìm thấy ${files.length} ảnh`);

const lib = path.join(import.meta.dirname, "node_modules/@vladmandic/face-api");
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage();
await page.route("https://models.local/**", (r) => r.fulfill({ path: path.join(lib, "model", new URL(r.request().url()).pathname.slice(1)) }));
await page.goto("about:blank");
await page.addScriptTag({ path: path.join(lib, "dist/face-api.js") });
await page.evaluate(async () => {
  const f = window.faceapi;
  await f.nets.ssdMobilenetv1.loadFromUri("https://models.local");
  await f.nets.faceLandmark68Net.loadFromUri("https://models.local");
  await f.nets.faceRecognitionNet.loadFromUri("https://models.local");
});

const photos = [];
let faces = 0, failed = 0;
for (const [i, f] of files.entries()) {
  const buf = await getImage(f);
  if (!buf) { failed++; continue; }
  const r = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = "data:image/jpeg;base64," + b64;
    await img.decode();
    const det = await window.faceapi.detectAllFaces(img, new window.faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 })).withFaceLandmarks().withFaceDescriptors();
    // bỏ mặt quá nhỏ (dưới 40 điểm ảnh), khó nhận chính xác
    return { w: img.naturalWidth, h: img.naturalHeight, d: det.filter((x) => x.detection.box.width >= 40).map((x) => Array.from(x.descriptor)) };
  }, buf.toString("base64")).catch(() => null);
  if (!r) { failed++; continue; }
  faces += r.d.length;
  photos.push({ id: f.id, n: f.n, w: r.w, h: r.h, f: r.d.map(enc) });
  if ((i + 1) % 25 === 0) console.log(`${i + 1}/${files.length} ảnh, ${faces} khuôn mặt`);
}
await browser.close();

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, id + ".json"), JSON.stringify({ schema: 1, id, photos }) + "\n");
const idxPath = path.join(OUT, "index.json");
const idx = fs.existsSync(idxPath) ? JSON.parse(fs.readFileSync(idxPath, "utf8")) : { schema: 1, albums: [] };
const now = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 19) + "+07:00";
const album = {
  id, title: arg("title", id), title_en: arg("title_en") || undefined, date: arg("date"), place: arg("place") || undefined, place_en: arg("place_en") || undefined,
  folder: local ? "" : "https://drive.google.com/drive/folders/" + folderId, count: photos.length, faces, updated_at: now,
  cover: (photos.find((p) => p.f.length) || photos[0] || {}).id,
};
idx.albums = [album, ...idx.albums.filter((a) => a.id !== id)].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
fs.writeFileSync(idxPath, JSON.stringify(idx, null, 1) + "\n");
console.log(`Xong: ${photos.length} ảnh, ${faces} khuôn mặt, ${failed} ảnh không đọc được.`);
if (!local && photos.length === 0) process.exit(1);
