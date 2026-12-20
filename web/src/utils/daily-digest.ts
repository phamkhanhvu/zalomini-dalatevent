/**
 * Bản tin "Hôm nay ở Đà Lạt": mỗi sáng app nhắc người dùng các sự kiện, chương trình Festival và show diễn trong ngày.
 * Thông báo hẹn sẵn trên máy (không cần máy chủ), dựng từ dữ liệu app đang có; mỗi lần mở app hoặc dữ liệu đổi thì hẹn lại.
 * File này không dùng gì của trình duyệt để chạy được trong kiểm thử tự động.
 */
import { tr } from "../i18n.ts";
import { arrange, DAY_MS, vnDate, vnMidnight, vnTime } from "./agenda.ts";
import type { AgendaItem } from "./agenda.ts";

/** Giờ gửi bản tin mỗi sáng (giờ Việt Nam) */
export const DIGEST_HOUR = 7;
export const DIGEST_MINUTE = 30;
/** Hẹn trước bao nhiêu ngày (iOS chỉ giữ 64 thông báo chờ) */
export const DIGEST_DAYS = 7;
const BODY_MAX = 230;

export interface Digest { date: string; at: number; title: string; body: string; count: number }

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

/** Bản tin của một ngày (yyyy-mm-dd, giờ VN) từ các mục lịch trong ngày đó; không có gì thì trả null */
export function digestFor(date: string, items: AgendaItem[]): Digest | null {
  const from = vnMidnight(date);
  const to = from + DAY_MS;
  const inDay = items.filter((x) => x.start < to && x.end >= from);
  if (!inDay.length) return null;
  const v = arrange(inDay);
  const timed = v.timed.filter((x) => x.start >= from);
  const parts: string[] = timed.map((x) => `${vnTime(x.start)} ${cut(x.title, 40)}${x.kind === "show" && x.label ? " (" + x.label + ")" : ""}`);
  // Mục cả ngày bắt đầu hôm nay (khai mạc triển lãm, ngày hội…) đáng nêu tên; mục kéo dài nhiều ngày chỉ đếm
  const startsToday = [...v.allDay, ...v.longRunning].filter((x) => x.start >= from);
  for (const x of startsToday) parts.push(cut(x.title, 40));
  const ongoing = inDay.length - timed.length - startsToday.length;
  let body = "";
  let shown = 0;
  for (const p of parts) {
    const next = body ? body + " · " + p : p;
    if (next.length > BODY_MAX - 70) break;
    body = next;
    shown++;
  }
  const more = parts.length - shown;
  const tail: string[] = [];
  if (more > 0) tail.push(tr(`+${more} chương trình khác`, `+${more} more`));
  if (ongoing > 0) tail.push(tr(`${ongoing} hoạt động đang mở cửa`, `${ongoing} ongoing`));
  const sep = body.endsWith("…") ? " " : ". ";
  if (tail.length) body = body ? body + sep + tail.join(", ") + "." : tail.join(", ") + ".";
  if (!body) return null;
  const dm = date.slice(8, 10) + "." + date.slice(5, 7);
  return {
    date,
    at: from + (DIGEST_HOUR * 60 + DIGEST_MINUTE) * 60000,
    title: tr(`Hôm nay ở Đà Lạt · ${dm}`, `Today in Da Lat · ${dm}`),
    body: cut(body, BODY_MAX),
    count: inDay.length,
  };
}

/** Bản tin cho các ngày tới, chỉ những bản còn ở tương lai */
export function upcomingDigests(items: AgendaItem[], now: number, days = DIGEST_DAYS): Digest[] {
  const out: Digest[] = [];
  const today = vnDate(now);
  for (let i = 0; i < days + 1 && out.length < days; i++) {
    const d = vnDate(vnMidnight(today) + i * DAY_MS);
    const g = digestFor(d, items);
    if (g && g.at > now) out.push(g);
  }
  return out;
}
