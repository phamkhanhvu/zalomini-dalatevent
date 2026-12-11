import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanBanners, findBanner } from "../src/utils/banners.ts";

test("cleanBanners giữ mục đúng dạng, bỏ mục sai", () => {
  const ok = { id: "khai-mac", type: "event", title: "Khai mạc", when: "20.12", files: { vuong: "khai-mac-vuong.jpg", doc: "khai-mac-doc.jpg", ngang: "khai-mac-ngang.jpg" } };
  const bad = { id: "x", title: "X", files: { vuong: "../a.jpg", doc: "x-doc.jpg", ngang: "x-ngang.jpg" } };
  const deal = { ...ok, id: "uu-dai-mlt", type: "deal", files: { vuong: "uu-dai-mlt-vuong.jpg", doc: "uu-dai-mlt-doc.jpg", ngang: "uu-dai-mlt-ngang.jpg" } };
  const l = cleanBanners({ items: [ok, bad, deal, null] });
  assert.equal(l.length, 2);
  assert.equal(findBanner(l, "khai-mac")?.files.doc, "khai-mac-doc.jpg");
  assert.equal(findBanner(l, "mlt", "deal")?.id, "uu-dai-mlt");
  assert.equal(findBanner(l, "mlt"), null);
  assert.deepEqual(cleanBanners("x"), []);
});
