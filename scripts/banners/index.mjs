// Tạo banner hàng loạt cho các chương trình Festival Hoa từ data/events.json bằng Satori (HTML/CSS → SVG)
// rồi resvg (SVG → PNG) và sharp (PNG → JPG). Mỗi chương trình ra 3 cỡ:
//   vuong  1080×1080 (bài đăng Facebook/Instagram/Zalo)
//   doc    1080×1350 (quảng cáo Facebook 4:5)
//   ngang  1200×630  (ảnh xem trước khi chia sẻ link)
// Cách chạy: node index.mjs [--out thư-mục] [--only id1,id2]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const IMG = path.join(ROOT, "web/src/static/img");
const args = process.argv.slice(2);
const arg = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const OUT = path.resolve(arg("--out", path.join(ROOT, "banners-out")));
const ONLY = arg("--only", "") ? new Set(arg("--only").split(",")) : null;

// Màu nhận diện DalatEvent (giống share-card.ts)
const INK = "#1b1440";
const ORANGE = "#f15a25";
const PINK = "#ff8fb1";

const font = (w) => fs.readFileSync(path.join(HERE, `fonts/BeVietnamPro-${w}.ttf`));
const FONTS = [
  { name: "BVP", data: font("Medium"), weight: 500, style: "normal" },
  { name: "BVP", data: font("Bold"), weight: 700, style: "normal" },
  { name: "BVP", data: font("ExtraBold"), weight: 800, style: "normal" },
];

const dataUri = (file) => "data:image/" + (file.endsWith(".png") ? "png" : "jpeg") + ";base64," + fs.readFileSync(file).toString("base64");
const LOGO = dataUri(path.join(IMG, "dalatevent-logo.png"));
const PHOTO = {
  "le-hoi": "that-quang-truong.jpg",
  "khong-gian-hoa": "that-vuon-hoa-thai-phien.jpg",
  "trien-lam": "that-san-may.jpg",
  "am-nhac": "that-show-may-lang-thang.jpg",
  "hoi-thao-the-thao": "that-tlty-thuyen.jpg",
  khac: "that-ho-xuan-huong-dem.jpg",
};
const photoCache = {};
const photoFor = (cat) => (photoCache[cat] ??= dataUri(path.join(IMG, PHOTO[cat] || PHOTO.khac)));

// ---------- Ngày giờ (chuỗi ISO đã mang +07:00 nên cắt chuỗi là đúng giờ Đà Lạt) ----------
const THU = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
const ymd = (iso) => iso.slice(0, 10);
const dm = (iso) => iso.slice(8, 10) + "." + iso.slice(5, 7);
const dmy = (iso) => dm(iso) + "." + iso.slice(0, 4);
const hm = (iso) => iso.slice(11, 16);
const weekday = (iso) => THU[new Date(ymd(iso) + "T00:00:00Z").getUTCDay()];

export function whenText(sessions) {
  const s = [...sessions].sort((a, b) => a.start_at.localeCompare(b.start_at));
  const a = s[0].start_at;
  const b = (s[s.length - 1].end_at || s[s.length - 1].start_at);
  const timed = s.length === 1 && !s[0].all_day && hm(a) !== "00:00";
  if (ymd(a) === ymd(b)) return weekday(a) + ", " + dmy(a) + (timed ? " · " + hm(a) : "");
  const left = a.slice(0, 4) === b.slice(0, 4) ? dm(a) : dmy(a);
  return left + " – " + dmy(b) + (timed ? " · từ " + hm(a) : "");
}

// ---------- Dựng cây phần tử cho Satori (không cần JSX) ----------
const h = (type, style, ...children) => ({ type, props: { style: { display: "flex", ...style }, children: children.flat().filter((c) => c !== null && c !== false && c !== "") } });
const img = (src, style) => ({ type: "img", props: { src, style } });

function pill(text, bg, color, size) {
  return h("div", { background: bg, color, fontSize: size, fontWeight: 800, letterSpacing: 1, padding: `${size * 0.45}px ${size * 0.9}px`, borderRadius: 999 }, text);
}

function infoRow(icon, text, size) {
  return h("div", { alignItems: "center", gap: size * 0.6, color: "#fff", fontSize: size, fontWeight: 700 },
    h("div", { width: size * 1.7, height: size * 1.7, borderRadius: 999, background: "rgba(255,255,255,0.18)", border: "2px solid rgba(255,255,255,0.35)", alignItems: "center", justifyContent: "center", fontSize: size * 0.85 }, icon),
    h("div", { flex: 1 }, text));
}

const titleSize = (t, base) => (t.length > 70 ? base * 0.72 : t.length > 45 ? base * 0.85 : base);

/** Bố cục vuông/dọc: ảnh phía trên, khối kính chữ phía dưới */
function tall(ev, W, H) {
  const photoH = Math.round(W * 0.5625);
  const s = W / 1080;
  return h("div", { width: W, height: H, background: INK, position: "relative", fontFamily: "BVP", flexDirection: "column" },
    img(ev.photo, { position: "absolute", top: 0, left: 0, width: W, height: photoH, objectFit: "cover" }),
    h("div", { position: "absolute", top: 0, left: 0, width: W, height: H, backgroundImage: `linear-gradient(180deg, rgba(27,20,64,0.15) 0%, rgba(27,20,64,0.35) ${Math.round((photoH / H) * 55)}%, ${INK} ${Math.round((photoH / H) * 100)}%, ${INK} 100%)` }),
    // vầng màu lễ hội
    h("div", { position: "absolute", left: -200 * s, bottom: -220 * s, width: 700 * s, height: 700 * s, borderRadius: 999, backgroundImage: `radial-gradient(circle, rgba(241,90,37,0.55) 0%, rgba(241,90,37,0) 70%)` }),
    h("div", { position: "absolute", right: -220 * s, bottom: 120 * s, width: 620 * s, height: 620 * s, borderRadius: 999, backgroundImage: `radial-gradient(circle, rgba(255,143,177,0.35) 0%, rgba(255,143,177,0) 70%)` }),
    // logo
    h("div", { position: "absolute", top: 44 * s, left: 44 * s, background: "#fff", borderRadius: 28 * s, padding: 12 * s, boxShadow: "0 8px 30px rgba(0,0,0,0.25)" },
      img(LOGO, { width: 150 * s, height: 120 * s })),
    ev.tentative ? h("div", { position: "absolute", top: 60 * s, right: 44 * s }, pill("LỊCH DỰ KIẾN", "rgba(27,20,64,0.75)", "#fff", 26 * s)) : null,
    // khối kính
    h("div", { position: "absolute", left: 56 * s, right: 56 * s, bottom: 120 * s, flexDirection: "column", gap: 26 * s, padding: `${44 * s}px ${48 * s}px`, borderRadius: 44 * s, background: "rgba(255,255,255,0.10)", border: "2px solid rgba(255,255,255,0.28)", boxShadow: "0 20px 60px rgba(0,0,0,0.35)" },
      h("div", {}, pill("FESTIVAL HOA ĐÀ LẠT 2026 · LẦN THỨ XI", ORANGE, "#fff", 24 * s)),
      h("div", { color: "#fff", fontSize: titleSize(ev.title, 68 * s), fontWeight: 800, lineHeight: 1.15 }, ev.title),
      h("div", { flexDirection: "column", gap: 16 * s, marginTop: 6 * s },
        infoRow("🗓", ev.when, 34 * s),
        infoRow("📍", ev.venue, 34 * s))),
    h("div", { position: "absolute", left: 0, right: 0, bottom: 44 * s, justifyContent: "center", alignItems: "center", gap: 14 * s, color: "rgba(255,255,255,0.85)", fontSize: 30 * s, fontWeight: 700 },
      h("div", { width: 12 * s, height: 12 * s, borderRadius: 999, background: PINK }), "dalatevent.com", h("div", { width: 12 * s, height: 12 * s, borderRadius: 999, background: PINK })));
}

/** Bố cục ngang 1200×630 (ảnh xem trước link) */
function wide(ev, W, H) {
  return h("div", { width: W, height: H, background: INK, position: "relative", fontFamily: "BVP" },
    img(ev.photo, { position: "absolute", top: 0, right: 0, width: W * 0.62, height: H, objectFit: "cover" }),
    h("div", { position: "absolute", top: 0, left: 0, width: W, height: H, backgroundImage: `linear-gradient(90deg, ${INK} 0%, ${INK} 38%, rgba(27,20,64,0.55) 62%, rgba(27,20,64,0.05) 100%)` }),
    h("div", { position: "absolute", left: -160, bottom: -220, width: 560, height: 560, borderRadius: 999, backgroundImage: `radial-gradient(circle, rgba(241,90,37,0.5) 0%, rgba(241,90,37,0) 70%)` }),
    h("div", { position: "absolute", top: 36, right: 36, background: "#fff", borderRadius: 22, padding: 10 },
      img(LOGO, { width: 112, height: 90 })),
    h("div", { position: "absolute", left: 56, top: 56, bottom: 56, width: 700, flexDirection: "column", justifyContent: "center", gap: 22 },
      h("div", { gap: 12 }, pill("FESTIVAL HOA ĐÀ LẠT 2026", ORANGE, "#fff", 20), ev.tentative ? pill("DỰ KIẾN", "rgba(255,255,255,0.18)", "#fff", 20) : null),
      h("div", { color: "#fff", fontSize: titleSize(ev.title, 54), fontWeight: 800, lineHeight: 1.15 }, ev.title),
      h("div", { flexDirection: "column", gap: 12 },
        infoRow("🗓", ev.when, 26),
        infoRow("📍", ev.venue, 26)),
      h("div", { color: "rgba(255,255,255,0.8)", fontSize: 22, fontWeight: 700, marginTop: 6 }, "dalatevent.com")));
}

// ---------- Dalat Deals ----------
const FS_REST = "https://firestore.googleapis.com/v1/projects/quay-hang-da-lat/databases/(default)/documents";
const fsVal = (v) => ("stringValue" in v ? v.stringValue : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? Number(v.doubleValue) : "booleanValue" in v ? v.booleanValue : undefined);
/** Ưu đãi đang cho khách dùng (đã công bố, đối tác đã xác nhận, còn hạn, còn lượt). Đọc REST công khai như app. */
export async function fetchDeals(now = Date.now()) {
  const res = await fetch(FS_REST + ":runQuery", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "deals" }], where: { fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "published" } } }, limit: 50 } }),
  });
  if (!res.ok) throw new Error("Firestore HTTP " + res.status);
  const out = [];
  for (const r of await res.json()) {
    if (!r.document?.fields) continue;
    const d = Object.fromEntries(Object.entries(r.document.fields).map(([k, v]) => [k, fsVal(v)]));
    d.id = r.document.name.split("/").pop();
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(d.id) || d.confirmed !== true || !d.title || !d.partner) continue;
    if (!(d.endAt > now) || !(d.limit > (d.count || 0))) continue;
    out.push(d);
  }
  return out;
}
const vnDate = (ms) => { const t = new Date(ms + 7 * 3600e3).toISOString(); return dmy(t); };
const clip = (t, n) => (t && t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t || "");

/** Bố cục ưu đãi: nền ảnh + khối kính, nhãn DALAT DEALS, tên đối tác, ưu đãi lớn, hạn dùng và số lượt */
function dealTall(dl, W, H) {
  const s = W / 1080;
  const photoH = Math.round(W * 0.5625);
  return h("div", { width: W, height: H, background: INK, position: "relative", fontFamily: "BVP", flexDirection: "column" },
    img(dl.photo, { position: "absolute", top: 0, left: 0, width: W, height: photoH, objectFit: "cover" }),
    h("div", { position: "absolute", top: 0, left: 0, width: W, height: H, backgroundImage: `linear-gradient(180deg, rgba(27,20,64,0.2) 0%, rgba(27,20,64,0.45) ${Math.round((photoH / H) * 55)}%, ${INK} ${Math.round((photoH / H) * 100)}%, ${INK} 100%)` }),
    h("div", { position: "absolute", left: -220 * s, bottom: -200 * s, width: 760 * s, height: 760 * s, borderRadius: 999, backgroundImage: `radial-gradient(circle, rgba(241,90,37,0.6) 0%, rgba(241,90,37,0) 70%)` }),
    h("div", { position: "absolute", right: -200 * s, top: photoH - 260 * s, width: 600 * s, height: 600 * s, borderRadius: 999, backgroundImage: `radial-gradient(circle, rgba(255,143,177,0.4) 0%, rgba(255,143,177,0) 70%)` }),
    h("div", { position: "absolute", top: 44 * s, left: 44 * s, background: "#fff", borderRadius: 28 * s, padding: 12 * s }, img(LOGO, { width: 150 * s, height: 120 * s })),
    h("div", { position: "absolute", top: 60 * s, right: 44 * s }, pill("DALAT DEALS", ORANGE, "#fff", 30 * s)),
    h("div", { position: "absolute", left: 56 * s, right: 56 * s, bottom: 120 * s, flexDirection: "column", gap: 22 * s, padding: `${44 * s}px ${48 * s}px`, borderRadius: 44 * s, background: "rgba(255,255,255,0.10)", border: "2px solid rgba(255,255,255,0.28)", boxShadow: "0 20px 60px rgba(0,0,0,0.35)" },
      h("div", { color: PINK, fontSize: 34 * s, fontWeight: 800, letterSpacing: 1 }, dl.partner.toUpperCase()),
      h("div", { color: "#fff", fontSize: titleSize(dl.title, 72 * s), fontWeight: 800, lineHeight: 1.12 }, dl.title),
      dl.summary ? h("div", { color: "rgba(255,255,255,0.85)", fontSize: 30 * s, fontWeight: 500, lineHeight: 1.35 }, dl.summary) : null,
      h("div", { flexDirection: "column", gap: 14 * s, marginTop: 4 * s },
        infoRow("⏳", dl.until, 32 * s),
        dl.place ? infoRow("📍", dl.place, 32 * s) : null),
      h("div", { marginTop: 8 * s, alignItems: "center", gap: 18 * s },
        h("div", { background: "#fff", color: INK, fontSize: 30 * s, fontWeight: 800, padding: `${16 * s}px ${30 * s}px`, borderRadius: 999 }, "🎟 Lấy mã trên app DalatEvent"),
        h("div", { color: "#fff", fontSize: 28 * s, fontWeight: 700 }, dl.left))),
    h("div", { position: "absolute", left: 0, right: 0, bottom: 44 * s, justifyContent: "center", alignItems: "center", gap: 14 * s, color: "rgba(255,255,255,0.85)", fontSize: 30 * s, fontWeight: 700 },
      h("div", { width: 12 * s, height: 12 * s, borderRadius: 999, background: PINK }), "dalatevent.com/#/uu-dai", h("div", { width: 12 * s, height: 12 * s, borderRadius: 999, background: PINK })));
}

function dealWide(dl, W, H) {
  return h("div", { width: W, height: H, background: INK, position: "relative", fontFamily: "BVP" },
    img(dl.photo, { position: "absolute", top: 0, right: 0, width: W * 0.6, height: H, objectFit: "cover" }),
    h("div", { position: "absolute", top: 0, left: 0, width: W, height: H, backgroundImage: `linear-gradient(90deg, ${INK} 0%, ${INK} 40%, rgba(27,20,64,0.55) 64%, rgba(27,20,64,0.05) 100%)` }),
    h("div", { position: "absolute", left: -160, bottom: -220, width: 560, height: 560, borderRadius: 999, backgroundImage: `radial-gradient(circle, rgba(241,90,37,0.55) 0%, rgba(241,90,37,0) 70%)` }),
    h("div", { position: "absolute", top: 36, right: 36, background: "#fff", borderRadius: 22, padding: 10 }, img(LOGO, { width: 112, height: 90 })),
    h("div", { position: "absolute", left: 56, top: 48, bottom: 48, width: 720, flexDirection: "column", justifyContent: "center", gap: 18 },
      h("div", { gap: 12, alignItems: "center" }, pill("DALAT DEALS", ORANGE, "#fff", 20), h("div", { color: PINK, fontSize: 22, fontWeight: 800 }, dl.partner.toUpperCase())),
      h("div", { color: "#fff", fontSize: titleSize(dl.title, 56), fontWeight: 800, lineHeight: 1.12 }, dl.title),
      h("div", { flexDirection: "column", gap: 10 }, infoRow("⏳", dl.until + " · " + dl.left, 24), dl.place ? infoRow("📍", dl.place, 24) : null),
      h("div", { color: "rgba(255,255,255,0.85)", fontSize: 22, fontWeight: 700, marginTop: 4 }, "🎟 Lấy mã trên app DalatEvent · dalatevent.com")));
}

export const SIZES = [
  { key: "vuong", W: 1080, H: 1080, build: tall },
  { key: "doc", W: 1080, H: 1350, build: tall },
  { key: "ngang", W: 1200, H: 630, build: wide },
];

// Emoji: Satori cần ảnh cho từng emoji. Vẽ bằng Twemoji (CC-BY 4.0) lấy từ jsDelivr, có lưu đệm.
const emojiCache = {};
async function loadAdditionalAsset(code, segment) {
  if (code !== "emoji") return undefined;
  const cp = [...segment].map((c) => c.codePointAt(0).toString(16)).filter((x) => x !== "fe0f").join("-");
  if (!emojiCache[cp]) {
    const local = path.join(HERE, "emoji", cp + ".svg");
    const svg = fs.existsSync(local) ? fs.readFileSync(local, "utf8") : null;
    emojiCache[cp] = svg ? "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64") : "";
  }
  return emojiCache[cp] || undefined;
}

async function render(node, W, H) {
  const svg = await satori(node, { width: W, height: H, fonts: FONTS, loadAdditionalAsset });
  const png = new Resvg(svg, { fitTo: { mode: "width", value: W } }).render().asPng();
  return sharp(png).jpeg({ quality: 86, mozjpeg: true }).toBuffer();
}

const DEAL_SIZES = [
  { key: "vuong", W: 1080, H: 1080, build: dealTall },
  { key: "doc", W: 1080, H: 1350, build: dealTall },
  { key: "ngang", W: 1200, H: 630, build: dealWide },
];
const DEAL_PHOTOS = ["md-cho-dem.jpg", "md-sang-ben-ho.jpg", "md-ca-phe-doi-thong.jpg", "md-hoang-hon-doi-co.jpg", "md-san-may-binh-minh.jpg"];

async function makeDeals(index) {
  let deals = [];
  try {
    deals = arg("--deals-file", "") ? JSON.parse(fs.readFileSync(arg("--deals-file"), "utf8")) : await fetchDeals();
  } catch (err) {
    console.log("Không đọc được ưu đãi:", err.message);
    return;
  }
  for (const [i, d] of deals.entries()) {
    const left = (d.limit || 0) - (d.count || 0);
    const dl = {
      title: clip(d.title, 90),
      partner: clip(d.partner, 40),
      summary: clip(d.summary, 110),
      place: clip(d.place, 70),
      until: "Đến hết " + vnDate(d.endAt),
      left: left <= 50 ? `Chỉ còn ${left} lượt` : `Còn ${left} lượt`,
      photo: dataUri(path.join(IMG, DEAL_PHOTOS[i % DEAL_PHOTOS.length])),
    };
    const files = {};
    for (const sz of DEAL_SIZES) {
      const name = `uu-dai-${d.id}-${sz.key}.jpg`;
      fs.writeFileSync(path.join(OUT, name), await render(sz.build(dl, sz.W, sz.H), sz.W, sz.H));
      files[sz.key] = name;
    }
    index.push({ id: "uu-dai-" + d.id, type: "deal", title: d.partner + ": " + d.title, when: dl.until, files });
    console.log("✓ ưu đãi", d.id);
  }
}

async function main() {
  const data = JSON.parse(fs.readFileSync(path.join(ROOT, "data/events.json"), "utf8"));
  const venues = Object.fromEntries(data.venues.map((v) => [v.id, v.name]));
  fs.mkdirSync(OUT, { recursive: true });
  const index = [];
  for (const e of data.events) {
    if (e.status !== "published" || (ONLY && !ONLY.has(e.id))) continue;
    const last = e.sessions.map((x) => x.end_at || x.start_at).sort().pop();
    if (!ONLY && Date.parse(last) < Date.now()) continue; // chương trình đã qua thì không làm banner
    const ev = {
      title: e.title,
      when: whenText(e.sessions),
      venue: e.venue_name || venues[e.venue_id] || (e.venue_ids || []).map((v) => venues[v]).filter(Boolean).join(" · ") || "Đà Lạt",
      tentative: !!e.tentative,
      photo: photoFor(e.category),
    };
    const files = {};
    for (const s of SIZES) {
      const name = `${e.id}-${s.key}.jpg`;
      fs.writeFileSync(path.join(OUT, name), await render(s.build(ev, s.W, s.H), s.W, s.H));
      files[s.key] = name;
    }
    index.push({ id: e.id, type: "event", title: e.title, when: ev.when, files });
    console.log("✓", e.id);
  }
  if (!args.includes("--no-deals")) await makeDeals(index);
  fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify({ generated_at: new Date().toISOString(), items: index }, null, 2) + "\n");
  console.log(`Xong ${index.length} chương trình × ${SIZES.length} cỡ → ${OUT}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((err) => { console.error(err); process.exit(1); });
