// Trang chia sẻ cho từng chương trình: <outDir>/su-kien/<mã>/index.html + og.jpg (ảnh 1200x630 vẽ bằng Satori, đổi sang ảnh bằng resvg rồi nén JPEG).
// Facebook, Zalo không chạy JavaScript nên không đọc được nội dung trang #/...; trang này có sẵn tiêu đề, mô tả, ảnh xem trước,
// rồi chuyển người xem sang trang chương trình trong site (#/chuong-trinh?xem=<mã>).
// Chạy tự động sau mỗi lần build (plugin trong vite.config.ts), đọc dữ liệu từ ../data/events.json.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.resolve(HERE, "..");
const ROOT = path.resolve(WEB, "..");
const SITE = "https://dalatevent.com/";
const SERIES = "festival-hoa-da-lat-2026";
const C = { orange: "#f15a25", green: "#1dae79", blue: "#29bce7", yellow: "#fcb11b", ink: "#0f1e33" };
const CAT_COLOR = { "khong-gian-hoa": C.green, "le-hoi": C.orange, "am-nhac": C.blue, "trien-lam": "#d98a00", "hoi-thao-the-thao": C.blue, khac: C.orange };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const dataUrl = (file, mime) => `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;

/** Ngày hiển thị: "20.12.2026" hoặc "01.06 – 03.01.2027" */
function dayLabel(sessions) {
  const d = (iso) => { const [y, m, dd] = iso.slice(0, 10).split("-"); return { y, m, dd }; };
  const a = d(sessions[0].start_at), last = sessions[sessions.length - 1], b = d(last.end_at || last.start_at);
  const time = !sessions[0].all_day && sessions.length === 1 ? sessions[0].start_at.slice(11, 16) + " · " : "";
  if (a.y === b.y && a.m === b.m && a.dd === b.dd) return `${time}${a.dd}.${a.m}.${a.y}`;
  return a.y === b.y ? `${a.dd}.${a.m} – ${b.dd}.${b.m}.${b.y}` : `${a.dd}.${a.m}.${a.y} – ${b.dd}.${b.m}.${b.y}`;
}
const h = (type, style, children) => ({ type, props: { style, children } });

function card(ev, venue, logo, photo) {
  const col = CAT_COLOR[ev.category] || C.orange, title = ev.title.length > 90 ? ev.title.slice(0, 88) + "…" : ev.title;
  const big = title.length > 70 ? 44 : title.length > 48 ? 52 : title.length > 30 ? 60 : 68;
  return h("div", { width: 1200, height: 630, display: "flex", background: "#fffaf3", fontFamily: "BVP, BVPvi" }, [
    h("div", { display: "flex", flexDirection: "column", width: 700, height: 630, padding: "48px 56px 44px", position: "relative" }, [
      h("div", { display: "flex", flexDirection: "column", maxHeight: 410, overflow: "hidden", paddingBottom: 8 }, [
        h("div", { display: "flex", alignItems: "center", gap: 14 }, [
          { type: "img", props: { src: logo, width: 120, height: 96, style: { objectFit: "contain" } } },
          h("div", { display: "flex", padding: "8px 18px", borderRadius: 40, background: col, color: "#fff", fontSize: 26, fontWeight: 700 }, "Festival Hoa Đà Lạt 2026"),
        ]),
        h("div", { display: "flex", marginTop: 34, fontSize: big, fontWeight: 800, color: C.ink, lineHeight: 1.12 }, title),
      ]),
      h("div", { position: "absolute", left: 56, top: 478, display: "flex", fontSize: 34, fontWeight: 700, color: col }, dayLabel(ev.sessions) + (ev.tentative ? " · dự kiến" : "")),
      h("div", { position: "absolute", left: 56, right: 30, top: 528, display: "flex", fontSize: 28, color: "#4a5568" }, "Tại " + (venue || ev.venue_name || "Đà Lạt")),
      h("div", { position: "absolute", left: 56, top: 582, display: "flex", gap: 8 }, [C.orange, C.green, C.blue, C.yellow].map((c) => h("div", { width: 70, height: 10, borderRadius: 6, background: c }, ""))),
    ]),
    h("div", { display: "flex", width: 500, height: 630, position: "relative" }, [
      { type: "img", props: { src: photo, width: 500, height: 630, style: { objectFit: "cover" } } },
      h("div", { position: "absolute", left: 24, right: 24, bottom: 26, display: "flex", justifyContent: "center", padding: "14px 0", borderRadius: 18, background: "rgba(15,30,51,.78)", color: "#fff", fontSize: 30, fontWeight: 700 }, "dalatevent.com"),
    ]),
  ]);
}

export async function buildSharePages(outDir) {
  const t0 = Date.now();
  const { default: satori } = await import("satori");
  const { Resvg } = await import("@resvg/resvg-js");
  const { default: jpeg } = await import("jpeg-js");
  const file = (p) => path.join(WEB, "node_modules/@fontsource/be-vietnam-pro/files", p);
  const fonts = [];
  for (const [w, sub] of [[400, "latin"], [400, "vietnamese"], [700, "latin"], [700, "vietnamese"], [800, "latin"], [800, "vietnamese"]])
    fonts.push({ name: sub === "latin" ? "BVP" : "BVPvi", weight: w, style: "normal", data: fs.readFileSync(file(`be-vietnam-pro-${sub}-${w}-normal.woff`)) });
  const logo = dataUrl(path.join(ROOT, "brand/dalatevent-logo-chinh-thuc.png"), "image/png");
  const PHOTOS = { "khong-gian-hoa": "that-vuon-hoa-thai-phien.jpg", "am-nhac": "that-show-may-lang-thang.jpg", "le-hoi": "that-quang-truong.jpg", "trien-lam": "that-san-may.jpg", "hoi-thao-the-thao": "that-tlty-thuyen.jpg", khac: "that-ho-xuan-huong-dem.jpg" };
  const photoCache = {};
  const photo = (cat) => { const f = PHOTOS[cat] || "that-vuon-hoa-thai-phien.jpg"; return (photoCache[f] ||= dataUrl(path.join(WEB, "src/static/img", f), "image/jpeg")); };

  const data = JSON.parse(fs.readFileSync(path.join(ROOT, "data/events.json"), "utf8"));
  const venues = new Map((data.venues || []).map((v) => [v.id, v.name]));
  const list = data.events.filter((e) => e.status === "published" && e.series === SERIES && e.sessions && e.sessions.length && /^[\w-]+$/.test(e.id));
  for (const ev of list) {
    const dir = path.join(outDir, "su-kien", ev.id);
    fs.mkdirSync(dir, { recursive: true });
    const svg = await satori(card(ev, venues.get(ev.venue_id), logo, photo(ev.category)), { width: 1200, height: 630, fonts, loadAdditionalAsset: async () => "" });
    const img = new Resvg(svg, { fitTo: { mode: "width", value: 1200 }, background: "#fffaf3" }).render();
    fs.writeFileSync(path.join(dir, "og.jpg"), jpeg.encode({ data: img.pixels, width: img.width, height: img.height }, 84).data);
    const url = `${SITE}su-kien/${ev.id}/`, go = `../../#/chuong-trinh?xem=${encodeURIComponent(ev.id)}`;
    const desc = `${dayLabel(ev.sessions)} · ${venues.get(ev.venue_id) || ev.venue_name || "Đà Lạt"}. ${ev.description || ""}`.trim();
    fs.writeFileSync(path.join(dir, "index.html"), `<!doctype html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(ev.title)} – Festival Hoa Đà Lạt 2026 | DalatEvent</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="DalatEvent"><meta property="og:locale" content="vi_VN">
<meta property="og:title" content="${esc(ev.title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${url}og.jpg"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><link rel="canonical" href="${url}">
<meta http-equiv="refresh" content="0; url=${go}"><script>location.replace(${JSON.stringify(go)})</script>
<style>body{font-family:system-ui,sans-serif;text-align:center;padding:3rem 1rem;color:#0f1e33}a{color:#f15a25;font-weight:700}</style>
</head><body><p>Đang mở <b>${esc(ev.title)}</b> trên DalatEvent…</p><p><a href="${go}">Bấm vào đây nếu trang không tự mở</a></p></body></html>
`);
  }
  console.log(`[share-pages] ${list.length} trang chia sẻ, ${((Date.now() - t0) / 1000).toFixed(1)} giây`);
  return list.map((e) => e.id);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  buildSharePages(path.resolve(process.argv[2] || path.join(WEB, "dist"))).catch((e) => { console.error(e); process.exit(1); });
}
