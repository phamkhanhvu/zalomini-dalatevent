/**
 * Phần tính toán cho thẻ "Bạn có đi không?" ở bảng chi tiết chương trình:
 * đọc/ghi lựa chọn (giữ trên máy người dùng) và link thêm vào Google Lịch.
 * Giờ tính theo Việt Nam như utils/agenda. Không dùng gì của trình duyệt để chạy được trong kiểm thử tự động.
 */
import { DAY_MS, vnDate, vnMidnight } from "./agenda.ts";
import type { PlanItem } from "./itinerary.ts";

export const RSVP_KEY = "dlev.rsvp";
export type Rsvp = "yes" | "maybe" | "no";
export type RsvpMap = Record<string, Rsvp>;

const OK: Rsvp[] = ["yes", "maybe", "no"];

/** Đọc bảng lựa chọn đã lưu; dữ liệu hỏng thì bỏ qua từng mục */
export function parseRsvp(raw: string | null): RsvpMap {
  try {
    const o = raw ? JSON.parse(raw) : {};
    const out: RsvpMap = {};
    if (o && typeof o === "object" && !Array.isArray(o)) for (const [k, v] of Object.entries(o)) if (OK.includes(v as Rsvp)) out[k] = v as Rsvp;
    return out;
  } catch (e) {
    return {};
  }
}

/** Đặt (hoặc bỏ, khi `v` rỗng) lựa chọn cho một chương trình */
export function setRsvp(map: RsvpMap, id: string, v: Rsvp | null): RsvpMap {
  const next = { ...map };
  if (v) next[id] = v;
  else delete next[id];
  return next;
}

const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
const ymd = (date: string) => date.replace(/-/g, "");

/** Link mở Google Lịch với sự kiện điền sẵn (giờ, địa điểm, ghi chú) */
export function googleCalendarUrl(it: PlanItem, link: string): string {
  const dates = it.allDay
    ? ymd(vnDate(it.start)) + "/" + ymd(vnDate(vnMidnight(vnDate(it.end)) + DAY_MS))
    : utc(it.start) + "/" + utc(it.end);
  const notes = [it.label, it.tentative ? "Lịch dự kiến, hãy kiểm tra lại trước khi đi." : "", it.endEstimated ? "Giờ kết thúc là ước lượng." : "", link].filter(Boolean).join("\n");
  const q = new URLSearchParams({ action: "TEMPLATE", text: it.title, dates, details: notes, location: it.venue, ctz: "Asia/Ho_Chi_Minh" });
  return "https://calendar.google.com/calendar/render?" + q.toString();
}
