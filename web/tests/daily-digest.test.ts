import test from "node:test";
import assert from "node:assert/strict";
import { buildAgenda } from "../src/utils/agenda.ts";
import { digestFor, upcomingDigests } from "../src/utils/daily-digest.ts";
import type { InEvent, InStage } from "../src/utils/agenda.ts";

const ev = (id: string, start: string, end: string, all_day: boolean): InEvent => ({
  id, title: id, category: "le-hoi", venue_name: "X", status: "published", tentative: false,
  sessions: [{ start_at: start, end_at: end, all_day }], source_url: null, verified_at: null,
});
const EVENTS = [
  ev("Khai mạc", "2026-12-20T20:00:00+07:00", "2026-12-20T22:00:00+07:00", false),
  ev("Triển lãm dài", "2026-12-01T00:00:00+07:00", "2026-12-31T23:59:00+07:00", true),
];
const STAGES: InStage[] = [{ id: "mlt", name: "Mây Lang Thang", kind: "dated", source_url: "", verified_at: "", items: [{ date: "2026-12-20", time: "17:00", title: "Ca sĩ A", url: "" }] }];
const items = buildAgenda(EVENTS, STAGES, Date.parse("2026-12-19T00:00:00+07:00"), Date.parse("2026-12-28T00:00:00+07:00"));

test("bản tin ngày có show và khai mạc", () => {
  const g = digestFor("2026-12-20", items)!;
  assert.ok(g);
  assert.match(g.title, /20\.12/);
  assert.ok(g.body.indexOf("17:00 Ca sĩ A (Mây Lang Thang)") < g.body.indexOf("20:00 Khai mạc"));
  assert.match(g.body, /1 hoạt động đang mở cửa/);
  assert.equal(g.at, Date.parse("2026-12-20T07:30:00+07:00"));
});

test("ngày chỉ có hoạt động dài ngày vẫn có bản tin ngắn", () => {
  const g = digestFor("2026-12-22", items)!;
  assert.equal(g.body, "1 hoạt động đang mở cửa.");
});

test("ngày không có gì thì không gửi", () => {
  assert.equal(digestFor("2027-02-01", items), null);
});

test("chỉ hẹn bản tin còn ở tương lai, tối đa 7", () => {
  const list = upcomingDigests(items, Date.parse("2026-12-20T09:00:00+07:00"));
  assert.equal(list[0].date, "2026-12-21");
  assert.ok(list.length <= 7);
});
