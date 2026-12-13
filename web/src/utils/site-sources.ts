/**
 * Nguồn dữ liệu cho tìm kiếm trên web (ô tìm trên trang chủ và ô tìm ở thanh trên):
 * địa điểm Festival/show, địa điểm Top list, gợi ý theo dữ liệu thật.
 */
import { getData } from "../data/store";
import { listPlaces } from "./places";
import { TopDoc } from "../data/toplist";
import type { SearchPlace } from "./search";
import type { AgendaItem } from "./agenda";
import { vnDayMonth, vnTime } from "./agenda";
import { isEn, tr } from "../i18n";

/** Ngày khai mạc lấy từ dữ liệu (series.start_at), để đổi ngày không cần làm bản app mới */
export function openingDay(): string {
  const at = getData().events.series?.[0]?.start_at || "";
  const m = /^\d{4}-(\d{2})-(\d{2})/.exec(at);
  return m ? `${m[2]}.${m[1]}` : "20.12";
}
export const HINTS = () => [tr("Hôm nay", "Today"), tr("Cuối tuần", "Weekend"), openingDay(), "Jazz", "Lâm Viên"];

/** Địa điểm Top list: chỉ tải khi người dùng bắt đầu gõ */
export function topPlaces(doc: TopDoc | null): SearchPlace[] {
  if (!doc) return [];
  const en = isEn();
  const name: Record<string, string> = {};
  doc.lists.forEach((l) => (name[l.id] = en ? l.name_en : l.name));
  return doc.places.map((p) => ({ id: p.id, name: p.name, hint: "Top list · " + (name[p.list] || "") + (p.address ? " · " + p.address.split(" · ")[0] : ""), to: "/top-list/" + p.list + "?p=" + encodeURIComponent(p.id) }));
}

export function places(): SearchPlace[] {
  const d = getData();
  return listPlaces(d.events.venues, d.shows.stages).map((p) => ({ id: p.id, name: p.name, hint: p.kind === "festival" ? tr("Địa điểm Festival", "Festival venue") : tr("Điểm diễn show", "Show venue") + (p.stageName && p.stageName !== p.name ? " · " + p.stageName : "") }));
}

/** Thời gian ngắn cho một dòng kết quả: "20.12 · 20:00" hoặc "20.12 · cả ngày" */
export function whenShort(it: AgendaItem): string {
  return vnDayMonth(it.start) + " · " + (it.allDay ? tr("cả ngày", "all day") : vnTime(it.start));
}
