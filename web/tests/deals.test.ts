import test from "node:test";
import assert from "node:assert/strict";
import { cleanDeal, dealErrors, dealState, fromRest, makeCode, popupDeals, pushDraft, pushRoute, seenAfter, unseenDeals, visibleDeals } from "../src/utils/deals.ts";

const T = Date.parse("2026-12-01T10:00:00+07:00");
const base = { title: "Mua 1 tặng 1", partner: "Quán Thử", summary: "s", terms: "Mỗi bàn một lần", place: "Đà Lạt", startAt: T - 1000, endAt: T + 86400000, limit: 50, count: 3, status: "published", confirmed: true, confirmedNote: "Chị A, 20.11" };
const mk = (o: Record<string, unknown> = {}, id = "thu-1") => cleanDeal(id, { ...base, ...o })!;

test("đọc tài liệu Firestore REST và làm sạch dữ liệu", () => {
  const r = fromRest({ name: "projects/x/databases/(default)/documents/deals/thu-1", fields: { title: { stringValue: "<b>Mua 1</b> tặng 1" }, partner: { stringValue: "Quán" }, startAt: { integerValue: "5" }, endAt: { doubleValue: 9 }, limit: { integerValue: "10" }, count: { integerValue: "0" }, confirmed: { booleanValue: true }, status: { stringValue: "published" } } })!;
  assert.equal(r.id, "thu-1");
  const d = cleanDeal(r.id, r.data)!;
  assert.ok(!/[<>]/.test(d.title));
  assert.equal(d.limit, 10);
  assert.equal(cleanDeal("Sai Mã", base), null);
  assert.equal(cleanDeal("x", { ...base, endAt: base.startAt }), null);
  assert.equal(cleanDeal("x", { ...base, limit: "nhiều" }), null);
  assert.equal(fromRest({}), null);
});

test("trạng thái: nháp và chưa xác nhận không bao giờ hiện với khách", () => {
  assert.equal(dealState(mk({ status: "draft" }), T), "hidden");
  assert.equal(dealState(mk({ confirmed: false }), T), "hidden");
  assert.equal(dealState(mk(), T), "active");
  assert.equal(dealState(mk({ startAt: T + 5000 }), T), "upcoming");
  assert.equal(dealState(mk({ count: 50 }), T), "soldout");
  assert.equal(dealState(mk({ endAt: T - 1, startAt: T - 5000 }), T), "ended");
  assert.equal(dealState(mk({ status: "paused" }), T), "paused");
});

test("danh sách cho khách: đang chạy trước, sắp mở, hết lượt; bỏ nháp, tạm dừng, đã kết thúc", () => {
  const list = [mk({ count: 50 }, "het"), mk({ startAt: T + 5000 }, "sap"), mk({}, "chay"), mk({ status: "draft" }, "nhap"), mk({ status: "paused" }, "dung"), mk({ status: "ended" }, "xong"), mk({ confirmed: false }, "chua-xn")];
  assert.deepEqual(visibleDeals(list, T).map((d) => d.id), ["chay", "sap", "het"]);
});

test("quản trị: không cho công bố khi đối tác chưa xác nhận; kiểm tra số lượt và thời gian", () => {
  assert.deepEqual(dealErrors(mk()), []);
  assert.equal(dealErrors({ ...mk(), confirmed: false }).length, 1);
  assert.equal(dealErrors({ ...mk(), confirmedNote: "" }).length, 1);
  assert.deepEqual(dealErrors({ ...mk(), status: "draft", confirmed: false, confirmedNote: "" }), []);
  assert.ok(dealErrors({ ...mk(), limit: 2 }).some((e) => e.includes("đã dùng")));
  assert.ok(dealErrors({ ...mk(), id: "Có Dấu" }).length >= 1);
});

test("mã đổi: 6 ký tự, không có chữ dễ nhầm", () => {
  for (let i = 0; i < 50; i++) assert.match(makeCode(), /^[A-HJ-NP-Z2-9]{6}$/);
});

test("mã đối tác cấp và trang đặt vé: làm sạch, chỉ nhận https", () => {
  const d = cleanDeal("mlt-10", { ...base, code: " DALATEVENT. MLT10 ", url: "https://maylangthang.com.vn/" })!;
  assert.equal(d.code, "DALATEVENT.MLT10");
  assert.equal(d.url, "https://maylangthang.com.vn/");
  assert.equal(cleanDeal("mlt-10", { ...base, url: "javascript:alert(1)" })!.url, "");
  assert.equal(cleanDeal("mlt-10", base)!.code, "");
});

test("ưu đãi mới: lần đầu dùng không có gì mới; sau đó chỉ ưu đãi đang mở hoặc sắp mở mà chưa thấy", () => {
  const list = [mk({}, "cu"), mk({}, "moi"), mk({ startAt: T + 5000 }, "sap-moi"), mk({ count: 50 }, "het-luot"), mk({ status: "draft" }, "nhap")];
  assert.deepEqual(unseenDeals(list, null, T), []);
  assert.deepEqual(unseenDeals(list, ["cu"], T).map((d) => d.id), ["moi", "sap-moi"]);
  // Xem trang ưu đãi xong thì mọi ưu đãi đang hiện đều thành đã thấy, kể cả cái hết lượt; nháp thì không
  const seen = seenAfter(list, ["cu", "da-go"], T);
  assert.deepEqual([...seen].sort(), ["cu", "da-go", "het-luot", "moi", "sap-moi"]);
  assert.deepEqual(unseenDeals(list, seen, T), []);
  // Giữ tối đa 200 mã gần nhất
  const many = Array.from({ length: 260 }, (_, i) => "x" + i);
  assert.equal(seenAfter([], many, T).length, 200);
  assert.equal(seenAfter([], many, T)[199], "x259");
});

test("bấm thông báo đẩy: chỉ mở ưu đãi khi mã đúng dạng, còn lại về trang ưu đãi", () => {
  assert.equal(pushRoute({ deal: "sense-mua-1-tang-1" }), "/uu-dai?d=sense-mua-1-tang-1");
  assert.equal(pushRoute({ deal: "../admin" }), "/uu-dai");
  assert.equal(pushRoute({ deal: "x?d=1#/admin" }), "/uu-dai");
  assert.equal(pushRoute({ deal: 5 }), "/uu-dai");
  assert.equal(pushRoute(null), "/");
  assert.equal(pushRoute("deal"), "/");
});

test("thông báo đẩy gợi ý: gọn một dòng, không vượt 60 và 140 ký tự", () => {
  const a = pushDraft(mk({ title: "Mua 1  tặng 1\ncà phê muối", summary: "Áp dụng cả tuần" }));
  assert.equal(a.title, "Ưu đãi mới: Mua 1 tặng 1 cà phê muối");
  assert.equal(a.body, "Quán Thử · Áp dụng cả tuần");
  const b = pushDraft(mk({ title: "x".repeat(120), summary: "y".repeat(300) }));
  assert.equal(b.title.length, 60);
  assert.equal(b.body.length, 140);
  assert.ok(b.title.endsWith("…") && b.body.endsWith("…"));
  assert.equal(pushDraft(mk({ summary: "" })).body, "Quán Thử");
});

test("hộp báo khi mở app: người mới cài cũng thấy; chỉ ưu đãi đang áp dụng, mỗi cái một lần, tối đa 3", () => {
  const list = [mk({}, "a"), mk({ startAt: T + 5000 }, "sap"), mk({ count: 50 }, "het"), mk({ status: "draft" }, "nhap"), mk({}, "b"), mk({}, "c"), mk({}, "d")];
  assert.deepEqual(popupDeals(list, [], T).map((d) => d.id), ["a", "b", "c"]);
  assert.deepEqual(popupDeals(list, ["a", "b"], T).map((d) => d.id), ["c", "d"]);
  assert.deepEqual(popupDeals(list, ["a", "b", "c", "d"], T), []);
});

test("thông báo chung: khoá route mở đúng trang trong app, chặn trang quản trị và đường lạ", () => {
  assert.equal(pushRoute({ route: "/festival" }), "/festival");
  assert.equal(pushRoute({ route: "/show?tab=lululola" }), "/show?tab=lululola");
  assert.equal(pushRoute({ route: "/quan-tri" }), "/");
  assert.equal(pushRoute({ route: "https://evil.com" }), "/");
  assert.equal(pushRoute({ route: "//evil.com" }), "/");
  assert.equal(pushRoute({ route: "/a/../quan-tri" }), "/");
  assert.equal(pushRoute({}), "/");
});
