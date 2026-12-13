import React, { FC, useEffect, useState } from "react";
import { adminListSubmissions } from "../platform/submissions";
import { adminListDeals } from "../platform/deals";
import { adminDealRequests, adminPartnerRequests } from "../platform/partners";
import { dealState } from "../utils/deals";
import type { EventsDoc, HappeningDoc, ShowsDoc } from "../data/store";

/* Giao diện khung của trang quản trị (kiểu Soft UI): biểu tượng, thanh dock, thẻ Tổng quan.
   Chỉ là phần nhìn; mọi thao tác lưu dữ liệu vẫn nằm ở pages/admin.tsx và các thẻ admin-*. */

const P: Record<string, React.ReactNode> = {
  overview: <><rect x="3.5" y="3.5" width="7" height="7" rx="2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" /><rect x="3.5" y="13.5" width="7" height="7" rx="2" /><rect x="13.5" y="13.5" width="7" height="7" rx="2" /></>,
  happening: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14h3" /></>,
  shows: <><path d="M9 18V5.5l11-2V16" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="17.5" cy="16" r="2.5" /></>,
  events: <><circle cx="12" cy="12" r="2.6" /><path d="M12 9.4c-1.6-2.4-1.2-5.4 0-6.4 1.2 1 1.6 4 0 6.4ZM14.6 12c2.4-1.6 5.4-1.2 6.4 0-1 1.2-4 1.6-6.4 0ZM12 14.6c1.6 2.4 1.2 5.4 0 6.4-1.2-1-1.6-4 0-6.4ZM9.4 12C7 13.6 4 13.2 3 12c1-1.2 4-1.6 6.4 0Z" /></>,
  deals: <><path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.4 1.4 0 0 1 0 2l-6.7 6.7a1.4 1.4 0 0 1-2 0Z" /><circle cx="8.2" cy="8.2" r="1.5" /></>,
  push: <path d="M6 10a6 6 0 0 1 12 0v5l2 3H4l2-3v-5m4 11h4" />,
  inbox: <><path d="M3.5 13.5 6 5a1.5 1.5 0 0 1 1.4-1h9.2A1.5 1.5 0 0 1 18 5l2.5 8.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19Z" /><path d="M3.5 13.5h4.5l1.5 2.5h5l1.5-2.5h4.5" /></>,
  partners: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.3a6.5 6.5 0 0 1 3.5 5.7" /></>,
  stats: <><path d="M4 20.5h16" /><rect x="5" y="11" width="3.2" height="7" rx="1" /><rect x="10.4" y="6" width="3.2" height="12" rx="1" /><rect x="15.8" y="13.5" width="3.2" height="4.5" rx="1" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
  refresh: <><path d="M20 11a8 8 0 0 0-14.3-4.6L4 8.5" /><path d="M4 3.5v5h5M4 13a8 8 0 0 0 14.3 4.6l1.7-2.1" /><path d="M20 20.5v-5h-5" /></>,
  site: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" /></>,
  logout: <><path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H15" /><path d="M10 16.5 5.5 12 10 7.5M5.5 12H15" /></>,
  user: <><circle cx="12" cy="8.5" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  chevron: <path d="m6 9 6 6 6-6" />,
  arrow: <path d="M5 12h14m-5-5 5 5-5 5" />,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
};

export const Icon: FC<{ name: string; size?: number }> = ({ name, size = 22 }) => (
  <svg className="sx-ico" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {P[name]}
  </svg>
);

export type AdminTab = "overview" | "happening" | "shows" | "events" | "deals" | "push" | "inbox" | "partners" | "stats";
export const ADMIN_TABS: { id: AdminTab; label: string; short: string; hint: string }[] = [
  { id: "overview", label: "Tổng quan", short: "Tổng quan", hint: "Tình hình nội dung hôm nay" },
  { id: "happening", label: "Sự kiện khác", short: "Sự kiện", hint: "Sự kiện ngoài Festival Hoa" },
  { id: "shows", label: "Lịch nhạc Sense", short: "Lịch nhạc", hint: "Lịch band hằng tuần của Sense Acoustic Cafe" },
  { id: "events", label: "Festival", short: "Festival", hint: "Chương trình Festival Hoa Đà Lạt" },
  { id: "deals", label: "Ưu đãi", short: "Ưu đãi", hint: "Dalat Deals: tạo, sửa, công bố" },
  { id: "push", label: "Thông báo", short: "Thông báo", hint: "Soạn thông báo đẩy cho người dùng app" },
  { id: "inbox", label: "Chờ duyệt", short: "Duyệt", hint: "Sự kiện mọi người gửi lên" },
  { id: "partners", label: "Đối tác", short: "Đối tác", hint: "Đăng ký đối tác và ưu đãi đề xuất" },
  { id: "stats", label: "Thống kê", short: "Thống kê", hint: "Số liệu ẩn danh theo ngày" },
];

/* ---------- Sáng / tối ---------- */
const THEME_KEY = "dalatevent.admin.theme";
export function useAdminTheme(): [boolean, () => void] {
  const [dark, setDark] = useState<boolean>(() => {
    try {
      const v = localStorage.getItem(THEME_KEY);
      if (v) return v === "dark";
    } catch (e) { /* trình duyệt chặn bộ nhớ */ }
    return false;
  });
  const toggle = () => setDark((d) => {
    try { localStorage.setItem(THEME_KEY, d ? "light" : "dark"); } catch (e) { /* bỏ qua */ }
    return !d;
  });
  return [dark, toggle];
}

/* ---------- Số mục đang chờ (để hiện chấm đỏ trên dock và thẻ Tổng quan) ---------- */
export interface AdminCounts { submissions: number | null; partners: number | null; dealReqs: number | null; dealsActive: number | null; dealsTotal: number | null }
const NONE: AdminCounts = { submissions: null, partners: null, dealReqs: null, dealsActive: null, dealsTotal: null };
export function useAdminCounts(enabled: boolean, round: number): AdminCounts {
  const [c, setC] = useState<AdminCounts>(NONE);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const put = (patch: Partial<AdminCounts>) => live && setC((x) => ({ ...x, ...patch }));
    adminListSubmissions().then((l) => put({ submissions: l.filter((s) => s.status === "new").length })).catch(() => undefined);
    adminPartnerRequests().then((l) => put({ partners: l.filter((s) => s.status === "new").length })).catch(() => undefined);
    adminDealRequests().then((l) => put({ dealReqs: l.filter((s) => s.status === "new").length })).catch(() => undefined);
    adminListDeals().then((l) => {
      const now = Date.now();
      put({ dealsActive: l.filter((d) => dealState(d, now) === "active").length, dealsTotal: l.length });
    }).catch(() => undefined);
    return () => { live = false; };
  }, [enabled, round]);
  return c;
}
export const badgeOf = (id: AdminTab, c: AdminCounts) =>
  id === "inbox" ? c.submissions || 0 : id === "partners" ? (c.partners || 0) + (c.dealReqs || 0) : 0;

/* ---------- Dock điều hướng ---------- */
export const Dock: FC<{ tab: AdminTab; onTab: (t: AdminTab) => void; counts: AdminCounts; dark: boolean; onTheme: () => void; logo: string }> = ({ tab, onTab, counts, dark, onTheme, logo }) => (
  <nav className="sx-dock" aria-label="Phần quản trị">
    <a className="sx-dock-logo" href="#/" title="Về trang chủ DalatEvent"><img src={logo} alt="DalatEvent" width={60} height={48} /></a>
    <div className="sx-dock-tabs" role="tablist" aria-orientation="vertical">
      {ADMIN_TABS.map((t) => {
        const n = badgeOf(t.id, counts);
        return (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="sx-nav" data-label={t.label} onClick={() => onTab(t.id)} aria-label={t.label + (n ? ", " + n + " mục đang chờ" : "")}>
            <span className="sx-nav-ico"><Icon name={t.id} /></span>
            <span className="sx-nav-txt">{t.short}</span>
            {n > 0 && <span className="sx-badge" aria-hidden="true">{n > 99 ? "99+" : n}</span>}
          </button>
        );
      })}
    </div>
    <button type="button" className="sx-theme" onClick={onTheme} aria-pressed={dark} title={dark ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"} aria-label={dark ? "Chuyển sang nền sáng" : "Chuyển sang nền tối"}>
      <span key={dark ? "m" : "s"} className="sx-theme-ico"><Icon name={dark ? "moon" : "sun"} /></span>
    </button>
  </nav>
);

/* ---------- Menu tài khoản ở góc phải ---------- */
export const AccountChip: FC<{ name: string; email: string; onLogout: () => void }> = ({ name, email, onLogout }) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as HTMLElement).closest(".sx-acc")) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const shown = name || email.split("@")[0] || "Quản trị viên";
  return (
    <div className="sx-acc">
      <button type="button" className="sx-acc-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="sx-avatar" aria-hidden="true">{(shown[0] || "Q").toUpperCase()}</span>
        <span className="sx-acc-copy"><i>Quản trị viên</i><b>{shown}</b></span>
        <span className="sx-acc-chev"><Icon name="chevron" size={16} /></span>
      </button>
      {open && (
        <div className="sx-pop" role="menu">
          {email && <p className="sx-pop-mail">{email}</p>}
          <a className="sx-pop-item" role="menuitem" href="#/"><Icon name="site" size={18} />Xem trang DalatEvent</a>
          <button type="button" className="sx-pop-item is-danger" role="menuitem" onClick={() => { setOpen(false); onLogout(); }}><Icon name="logout" size={18} />Đăng xuất</button>
        </div>
      )}
    </div>
  );
};

/* ---------- Thẻ Tổng quan ---------- */
const dmy = (d: string) => d.slice(8, 10) + "." + d.slice(5, 7);
const today = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const num = (n: number | null) => (n === null ? "…" : n.toLocaleString("vi-VN"));

export const Overview: FC<{ events: EventsDoc; shows: ShowsDoc; happening: HappeningDoc; counts: AdminCounts; onTab: (t: AdminTab) => void }> = ({ events, shows, happening, counts, onTab }) => {
  const d0 = today();
  const evs = events.events;
  const live = evs.filter((e) => e.status === "published").length;
  const off = evs.filter((e) => e.status === "postponed" || e.status === "cancelled").length;
  const hapNow = happening.items.filter((h) => h.start_date <= d0 && h.end_date >= d0).length;
  const sense = shows.stages.find((s) => s.id === "sense-acoustic");
  const waiting = (counts.submissions ?? 0) + (counts.partners ?? 0) + (counts.dealReqs ?? 0);
  const waitKnown = counts.submissions !== null || counts.partners !== null || counts.dealReqs !== null;
  const upcoming = evs
    .filter((e) => e.status !== "draft")
    .flatMap((e) => e.sessions.map((s) => ({ e, at: s.start_at })))
    .filter((x) => x.at.slice(0, 10) >= d0)
    .sort((a, b) => a.at.localeCompare(b.at))
    .slice(0, 5);
  const kpis: { tab: AdminTab; tone: string; label: string; value: string; sub: string }[] = [
    { tab: "events", tone: "orange", label: "Chương trình Festival", value: num(evs.length), sub: live + " đang công bố" + (off ? " · " + off + " hoãn/hủy" : "") },
    { tab: "happening", tone: "blue", label: "Sự kiện khác", value: num(happening.items.length), sub: hapNow + " đang diễn ra hôm nay" },
    { tab: "deals", tone: "green", label: "Ưu đãi đang áp dụng", value: num(counts.dealsActive), sub: counts.dealsTotal === null ? "đang tải…" : counts.dealsTotal + " ưu đãi trong hệ thống" },
    { tab: waiting && (counts.submissions ?? 0) === 0 ? "partners" : "inbox", tone: "yellow", label: "Đang chờ duyệt", value: waitKnown ? num(waiting) : "…", sub: (counts.submissions ?? 0) + " sự kiện · " + ((counts.partners ?? 0) + (counts.dealReqs ?? 0)) + " đối tác/ưu đãi" },
  ];
  return (
    <div className="sx-ov">
      <div className="sx-kpis">
        {kpis.map((k) => (
          <button key={k.label} type="button" className={"sx-kpi tone-" + k.tone} onClick={() => onTab(k.tab)}>
            <span className="sx-kpi-ico"><Icon name={k.tab} /></span>
            <i>{k.label}</i>
            <b>{k.value}</b>
            <small>{k.sub}</small>
          </button>
        ))}
      </div>
      <div className="sx-ov-grid">
        <section className="sx-card">
          <header className="sx-card-head"><h3>Festival sắp diễn ra</h3><button type="button" className="sx-link" onClick={() => onTab("events")}>Sửa lịch <Icon name="arrow" size={16} /></button></header>
          {upcoming.length === 0 ? <p className="muted small">Không còn suất nào sắp tới.</p> : (
            <ul className="sx-list">
              {upcoming.map(({ e, at }) => (
                <li key={e.id + at}>
                  <span className="sx-date"><b>{dmy(at)}</b><i>{at.slice(11, 16) === "00:00" ? "cả ngày" : at.slice(11, 16)}</i></span>
                  <span className="sx-list-main"><b>{e.title}</b><i>{e.venue_name}</i></span>
                  {e.status !== "published" && <span className={"sx-pill is-" + e.status}>{e.status === "postponed" ? "Tạm hoãn" : e.status === "cancelled" ? "Đã hủy" : "Chờ"}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="sx-card">
          <header className="sx-card-head"><h3>Lịch nhạc Sense tuần này</h3><button type="button" className="sx-link" onClick={() => onTab("shows")}>Sửa <Icon name="arrow" size={16} /></button></header>
          {!sense || sense.items.length === 0 ? <p className="muted small">Chưa có lịch.</p> : (
            <ul className="sx-list is-compact">
              {sense.items.map((it, i) => (
                <li key={i}>
                  <span className="sx-wd">{(it.weekday_label || "").replace("Thứ ", "T").replace("Chủ nhật", "CN")}</span>
                  <span className="sx-list-main"><b>{it.title || "(chưa có band)"}</b><i>{it.time}</i></span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="sx-card sx-quick">
          <header className="sx-card-head"><h3>Việc hay làm</h3></header>
          <div className="sx-quick-grid">
            <button type="button" onClick={() => onTab("inbox")}><Icon name="inbox" />Duyệt sự kiện gửi lên{(counts.submissions ?? 0) > 0 && <span className="sx-badge">{counts.submissions}</span>}</button>
            <button type="button" onClick={() => onTab("happening")}><Icon name="happening" />Thêm sự kiện khác</button>
            <button type="button" onClick={() => onTab("deals")}><Icon name="deals" />Tạo ưu đãi mới</button>
            <button type="button" onClick={() => onTab("push")}><Icon name="push" />Soạn thông báo app</button>
          </div>
          <p className="muted small sx-updated">Dữ liệu cập nhật: {happening.updated_label || dmy(happening.updated_at || d0)}</p>
        </section>
      </div>
    </div>
  );
};
