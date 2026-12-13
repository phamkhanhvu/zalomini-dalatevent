import test from "node:test";
import assert from "node:assert/strict";
import { buildAgenda } from "../src/utils/agenda.ts";
import type { InEvent } from "../src/utils/agenda.ts";
import { highlight, pushRecent, readRecent, siteHits } from "../src/utils/site-search.ts";

const NOW = Date.parse("2026-11-23T08:00:00+07:00");
const EVENTS: InEvent[] = [
  { id: "khai-mac", series: "f", title: "Khai mạc Festival Hoa Đà Lạt lần thứ XI", category: "le-hoi", venue_name: "Quảng trường Lâm Viên", status: "published", tentative: false, sessions: [{ start_at: "2026-12-20T20:00:00+07:00", end_at: "2026-12-20T22:00:00+07:00", all_day: false }], source_url: null, verified_at: null },
];
const agendaFor = (from: number, to: number) => buildAgenda(EVENTS, [], from, to, NOW + 14 * 86400000, []);
const PLACES = [{ id: "lv", name: "Quảng trường Lâm Viên", hint: "Địa điểm Festival" }, { id: "cafe", name: "Mây Lang Thang", hint: "Top list · Cafe", to: "/top-list/cafe?p=cafe" }];
const DEALS = [{ id: "mlt", title: "Giảm 10% vé show", partner: "Mây Lang Thang", summary: "Nhập mã khi đặt vé" }];
const run = (q: string) => siteHits(q, NOW, agendaFor, PLACES, DEALS, () => "20.12");

test("gộp sự kiện, ưu đãi và địa điểm, không cần gõ dấu", () => {
  const r = run("lam vien");
  assert.deepEqual(r.hits.map((h) => h.kind), ["event", "place"]);
  assert.equal(r.hits[0].sub, "20.12 · Quảng trường Lâm Viên");
  const m = run("may lang");
  assert.deepEqual(m.hits.map((h) => h.kind + ":" + h.to), ["deal:/uu-dai?d=mlt", "place:/top-list/cafe?p=cafe"]);
});

test("câu quá ngắn thì chưa tìm, không thấy thì báo trống", () => {
  assert.deepEqual(run("a"), { hits: [], empty: false });
  assert.equal(run("khong co gi").empty, true);
});

test("tô đậm đúng chữ gốc dù gõ không dấu", () => {
  const segs = highlight("Hồ Xuân Hương", "xuan");
  assert.deepEqual(segs, [{ t: "Hồ ", hit: false }, { t: "Xuân", hit: true }, { t: " Hương", hit: false }]);
  assert.deepEqual(highlight("Đà Lạt", "da"), [{ t: "Đà", hit: true }, { t: " Lạt", hit: false }]);
});

test("nhớ 5 câu tìm gần nhất, bỏ trùng không phân biệt dấu", () => {
  const m = new Map<string, string>();
  const store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  ["jazz", "Lâm Viên", "lam vien", "a", "chợ", "hoa", "show", "cafe"].forEach((q) => pushRecent(store, q));
  assert.deepEqual(readRecent(store), ["cafe", "show", "hoa", "chợ", "lam vien"]);
  assert.deepEqual(readRecent(null), []);
});
