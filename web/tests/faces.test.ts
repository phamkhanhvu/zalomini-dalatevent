import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeFace, encodeFace, findMatches, distance } from "../src/utils/faces.ts";

const vec = (seed: number) => Array.from({ length: 128 }, (_, i) => Math.sin(seed * 7.3 + i * 0.37) * 0.12);

test("mã hoá dấu khuôn mặt gọn 128 byte, giải mã sai số rất nhỏ", () => {
  const v = vec(1);
  const s = encodeFace(v);
  assert.equal(atob(s).length, 128);
  assert.ok(distance(decodeFace(s), v) < 0.01);
});

test("tìm đúng ảnh có mặt khách, xếp gần nhất trước, bỏ ảnh người khác", () => {
  const me = vec(1), other = vec(5);
  const near = me.map((x, i) => x + (i % 2 ? 0.01 : -0.01));
  const photos = [
    { id: "a", f: [encodeFace(other)] },
    { id: "b", f: [encodeFace(other), encodeFace(near)] },
    { id: "c", f: [encodeFace(me)] },
    { id: "d", f: [] },
  ];
  const r = findMatches(photos, [me]);
  assert.deepEqual(r.map((m) => m.photo.id), ["c", "b"]);
  assert.ok(r.every((m) => m.sure));
  assert.deepEqual(findMatches(photos, []), []);
});
