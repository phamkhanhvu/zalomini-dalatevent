/**
 * Top list Đà Lạt: danh sách địa điểm theo chủ đề (data/toplist.json, nhập từ bảng "200 Top List").
 * Tệp khá lớn nên chỉ tải khi mở trang Top list, không đóng gói sẵn vào app.
 */
import { DATA_URL } from "./store";

export interface TopGroup { id: string; name: string; name_en: string }
export interface TopList { id: string; group: string; name: string; name_en: string; count: number }
export interface TopPlace {
  id: string;
  list: string;
  name: string;
  address: string;
  lat: number | null;
  lng: number | null;
  desc: string;
  desc_en?: string;
  clip: string;
  img?: boolean;
  /** Nhiều cơ sở: mỗi cơ sở có địa chỉ và toạ độ riêng */
  branches?: TopBranch[];
}
export interface TopBranch { name: string; name_en?: string; address: string; lat: number; lng: number }

/** Khoảng cách tới cơ sở gần nhất (hoặc toạ độ chính) */
export function nearest(p: TopPlace, pos: { lat: number; lng: number } | null, dist: (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => number): { km: number | null; at: { lat: number; lng: number } | null } {
  const pts = p.branches?.length ? p.branches : p.lat !== null && p.lng !== null ? [{ lat: p.lat, lng: p.lng }] : [];
  if (!pts.length) return { km: null, at: null };
  if (!pos) return { km: null, at: pts[0] };
  let best = pts[0], km = dist(pos, pts[0]);
  for (const b of pts.slice(1)) { const d = dist(pos, b); if (d < km) { km = d; best = b; } }
  return { km, at: best };
}
export interface TopDoc { schema: number; updated_at: string; groups: TopGroup[]; lists: TopList[]; places: TopPlace[] }

let cache: Promise<TopDoc> | null = null;

export function loadToplist(): Promise<TopDoc> {
  if (!cache) {
    cache = fetch(DATA_URL + "toplist.json", { cache: "no-cache" })
      .then((r) => {
        if (!r.ok) throw new Error("toplist " + r.status);
        return r.json() as Promise<TopDoc>;
      })
      .then((d) => {
        if (d.schema !== 1 || !Array.isArray(d.places)) throw new Error("toplist schema");
        // đếm lại số địa điểm mỗi danh sách (địa điểm bổ sung không nằm trong số đếm của bảng gốc)
        const n: Record<string, number> = {};
        d.places.forEach((p) => (n[p.list] = (n[p.list] || 0) + 1));
        d.lists.forEach((l) => (l.count = n[l.id] || 0));
        return d;
      })
      .catch((e) => {
        cache = null;
        throw e;
      });
  }
  return cache;
}

export const topImage = (p: TopPlace) => (p.img ? DATA_URL + "toplist-img/" + p.id + ".webp" : "");
