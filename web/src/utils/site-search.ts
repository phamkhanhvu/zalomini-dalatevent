/**
 * Phần tìm kiếm dùng chung cho ô tìm ở thanh trên và ô tìm trên trang chủ:
 * gộp kết quả sự kiện, địa điểm, ưu đãi thành một danh sách gọn; tô đậm phần khớp
 * (không phân biệt dấu); nhớ các câu tìm gần đây. Không dùng gì của trình duyệt
 * ngoài bộ nhớ được truyền vào, để chạy được trong kiểm thử.
 */
import { fold, search } from "./search.ts";
import type { SearchPlace } from "./search.ts";
import type { AgendaItem } from "./agenda.ts";

export type HitKind = "event" | "place" | "deal";
export interface SiteHit {
  key: string;
  kind: HitKind;
  title: string;
  sub: string;
  /** Trang trong web để mở (đường dẫn của router) */
  to?: string;
  /** Link ngoài (trang bán vé của show) */
  url?: string;
}
export interface DealLite { id: string; title: string; partner: string; summary?: string }

/** Gộp kết quả: sự kiện trước, rồi ưu đãi, rồi địa điểm; tối đa `max` dòng */
export function siteHits(
  query: string,
  now: number,
  agendaFor: (from: number, to: number) => AgendaItem[],
  places: SearchPlace[],
  deals: DealLite[],
  when: (it: AgendaItem) => string,
  max = 8
): { hits: SiteHit[]; empty: boolean } {
  const raw = query.trim();
  if (raw.length < 2) return { hits: [], empty: false };
  const r = search(raw, now, agendaFor, places);
  const tokens = (r.date ? r.date.rest : fold(raw)).split(" ").filter(Boolean);
  const ev: SiteHit[] = r.items.map((it) => ({
    key: "e:" + it.key,
    kind: "event",
    title: it.title,
    sub: [when(it), it.venue].filter(Boolean).join(" · "),
    to: it.programId ? "/chuong-trinh?xem=" + encodeURIComponent(it.programId) : it.url ? undefined : "/show",
    url: it.programId ? undefined : it.url,
  }));
  const dl: SiteHit[] = r.date || !tokens.length ? [] : deals
    .filter((d) => tokens.every((t) => fold(d.title + " " + d.partner + " " + (d.summary || "")).includes(t)))
    .map((d) => ({ key: "d:" + d.id, kind: "deal", title: d.title, sub: d.partner, to: "/uu-dai?d=" + encodeURIComponent(d.id) }));
  const pl: SiteHit[] = r.places.map((p) => ({ key: "p:" + p.id, kind: "place", title: p.name, sub: p.hint, to: p.to || "/dia-diem/" + p.id }));
  // Chia đều chỗ để mỗi loại đều có mặt khi cùng khớp
  const out: SiteHit[] = [];
  const pools = [ev, dl, pl];
  for (let i = 0; out.length < max && pools.some((p) => p.length > i); i++) {
    for (const p of pools) if (p[i] && out.length < max) out.push(p[i]);
  }
  const order: Record<HitKind, number> = { event: 0, deal: 1, place: 2 };
  out.sort((a, b) => order[a.kind] - order[b.kind]);
  return { hits: out, empty: out.length === 0 };
}

/** Đánh dấu các đoạn khớp với từng từ trong câu tìm, không phân biệt dấu và hoa thường */
export function highlight(text: string, query: string): { t: string; hit: boolean }[] {
  const tokens = fold(query).split(" ").filter((t) => t.length >= 1);
  if (!tokens.length || !text) return [{ t: text, hit: false }];
  // Gấp từng ký tự để biết vị trí khớp trên chuỗi gốc
  let folded = "";
  const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const f = text[i].normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
    for (let k = 0; k < f.length; k++) {
      folded += f[k];
      at.push(i);
    }
  }
  const mark = new Array(text.length).fill(false);
  for (const t of tokens) {
    let from = 0;
    for (;;) {
      const j = folded.indexOf(t, from);
      if (j < 0) break;
      for (let k = j; k < j + t.length; k++) mark[at[k]] = true;
      from = j + t.length;
    }
  }
  const out: { t: string; hit: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = out[out.length - 1];
    if (last && last.hit === mark[i]) last.t += text[i];
    else out.push({ t: text[i], hit: mark[i] });
  }
  return out;
}

export const RECENT_KEY = "de-recent-search";
interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void }

export function readRecent(store: Store | null): string[] {
  try {
    const arr = JSON.parse((store && store.getItem(RECENT_KEY)) || "[]");
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "string").slice(0, 5) : [];
  } catch (e) {
    return [];
  }
}

/** Đưa câu tìm lên đầu, bỏ trùng (không phân biệt dấu), giữ 5 câu gần nhất */
export function pushRecent(store: Store | null, q: string): string[] {
  const s = q.trim().slice(0, 60);
  const prev = readRecent(store);
  if (s.length < 2) return prev;
  const next = [s, ...prev.filter((x) => fold(x) !== fold(s))].slice(0, 5);
  try {
    store && store.setItem(RECENT_KEY, JSON.stringify(next));
  } catch (e) {
    /* bộ nhớ đầy hoặc bị chặn: bỏ qua */
  }
  return next;
}
