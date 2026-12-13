// Lucian UX/UI element #074 — MIT License, (c) 2026 Seokwoooo
import React, { FC, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import "../css/ux/tokens.css";
import "../css/ux/u074.css";
import { NotifItem, useNotifications } from "../utils/notifications";
import { reduceMotion } from "../utils/motion";
import { tr } from "../i18n";

const day = (ms: number) => new Date(ms).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
const when = (it: NotifItem) => (it.state === "upcoming" ? tr("Mở từ ", "Opens ") + day(it.startAt) : tr("Áp dụng đến ", "Until ") + day(it.endAt));

/**
 * Chuông thông báo trên thanh đầu trang: số chưa đọc, danh sách xổ xuống (ưu đãi mới đã công bố).
 * Có ưu đãi mới thì chuông rung, số nảy lên, dòng mới trượt vào đầu danh sách. Bấm một dòng thì đánh dấu đã đọc và mở ưu đãi đó.
 */
export const NotifBell: FC = () => {
  const navigate = useNavigate();
  const { items, unread, isUnread, markRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [ring, setRing] = useState(false);
  const [entering, setEntering] = useState<Set<string>>(new Set());
  const root = useRef<HTMLDivElement>(null);
  const bell = useRef<HTMLButtonElement>(null);
  const pan = useRef<HTMLDivElement>(null);
  const badge = useRef<HTMLSpanElement>(null);
  const known = useRef<Set<string> | null>(null);
  const prevUnread = useRef(0);
  const timers = useRef<number[]>([]);
  const uid = "u074-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");

  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), []);

  // Dòng mới (xuất hiện sau lần tải đầu): trượt vào từ trên
  useEffect(() => {
    if (!items) return;
    const ids = items.map((i) => i.id);
    if (known.current && !reduceMotion()) {
      const fresh = ids.filter((id) => !known.current!.has(id));
      if (fresh.length) {
        setEntering(new Set(fresh));
        requestAnimationFrame(() => requestAnimationFrame(() => setEntering(new Set())));
      }
    }
    known.current = new Set(ids);
  }, [items ? items.map((i) => i.id).join("|") : ""]);

  // Số chưa đọc tăng: chuông rung, số nảy lên
  useEffect(() => {
    if (unread > prevUnread.current && !reduceMotion()) {
      setRing(false);
      requestAnimationFrame(() => setRing(true));
      badge.current?.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.5)" }, { transform: "scale(1)" }], { duration: 450, easing: "cubic-bezier(.34,1.5,.64,1)" });
    }
    prevUnread.current = unread;
  }, [unread]);

  // Ẩn hẳn khỏi bàn phím và trình đọc màn hình khi gập
  useEffect(() => {
    const el = pan.current;
    if (!el) return;
    if (open) el.removeAttribute("inert");
    else el.setAttribute("inert", "");
  }, [open]);

  // Mũi nhọn của khung chỉ đúng vào chuông (khung bám mép phải màn hình)
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const b = bell.current?.getBoundingClientRect();
      if (!b || !pan.current || !root.current) return;
      // Đọc mép phải theo CSS (khung đang co giãn nên không đo bằng getBoundingClientRect)
      const right = document.documentElement.clientWidth - (parseFloat(getComputedStyle(pan.current).right) || 0);
      root.current.style.setProperty("--ar", Math.max(10, Math.round(right - (b.left + b.width / 2) - 7)) + "px");
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  // Bấm ra ngoài thì gập lại
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [open]);

  const list = items || [];
  const shown = onlyUnread ? list.filter((it) => isUnread(it.id)) : list;

  const markAll = () => {
    const ids = list.filter((it) => isUnread(it.id)).map((it) => it.id);
    ids.forEach((id, i) => {
      if (i === 0 || reduceMotion()) markRead(id);
      else timers.current.push(window.setTimeout(() => markRead(id), i * 110));
    });
  };

  const openItem = (it: NotifItem) => {
    markRead(it.id);
    setOpen(false);
    navigate(it.route);
  };

  return (
    <div
      ref={root}
      className={"u074" + (open ? "" : " is-closed")}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          bell.current?.focus();
        }
      }}
    >
      <button
        ref={bell}
        className={"u074-bell" + (ring ? " ring" : "")}
        type="button"
        aria-expanded={open}
        aria-controls={uid}
        aria-label={tr("Thông báo", "Notifications") + (unread ? ", " + unread + tr(" chưa đọc", " unread") : "")}
        onClick={() => setOpen((v) => !v)}
        onAnimationEnd={() => setRing(false)}
      >
        <svg viewBox="0 0 22 22" aria-hidden="true"><path d="M5.5 15V10a5.5 5.5 0 0 1 11 0v5l1.5 1.5h-14zM9 18.5a2 2 0 0 0 4 0" /></svg>
        <span ref={badge} className={"u074-badge" + (unread ? "" : " zero")} aria-hidden="true">{unread > 99 ? "99+" : unread}</span>
      </button>
      <div ref={pan} id={uid} className="u074-pan" role="region" aria-label={tr("Danh sách thông báo", "Notification list")}>
        <div className="u074-ph" role="tablist" aria-label={tr("Loại thông báo", "Notification type")}>
          <button className="u074-tab" type="button" role="tab" aria-selected={!onlyUnread} aria-controls={uid + "-l"} onClick={() => setOnlyUnread(false)}>{tr("Tất cả", "All")}</button>
          <button className="u074-tab" type="button" role="tab" aria-selected={onlyUnread} aria-controls={uid + "-l"} onClick={() => setOnlyUnread(true)}>{tr("Chưa đọc", "Unread")}</button>
          <button className="u074-all" type="button" disabled={!unread} onClick={markAll}>{tr("Đánh dấu đã đọc", "Mark all read")}</button>
        </div>
        <ul className="u074-list" id={uid + "-l"} aria-live="polite">
          {!items ? (
            <li className="u074-empty">{tr("Đang tải…", "Loading…")}</li>
          ) : !shown.length ? (
            <li className="u074-empty">
              {list.length ? (
                <b>{tr("Bạn đã đọc hết thông báo", "You're all caught up")}</b>
              ) : (
                <React.Fragment>
                  <b>{tr("Chưa có thông báo nào", "No notifications yet")}</b>
                  {tr("Ưu đãi mới sẽ hiện ở đây.", "New offers will show up here.")}
                </React.Fragment>
              )}
            </li>
          ) : (
            shown.map((it) => {
              const un = isUnread(it.id);
              const lead = tr("Ưu đãi mới: ", "New offer: ") + it.partner;
              return (
                <li key={it.id} className={"u074-it" + (entering.has(it.id) ? " new" : "")}>
                  <div>
                    <button
                      className={"u074-row" + (un ? "" : " read")}
                      type="button"
                      aria-label={lead + ". " + it.title + ". " + when(it) + (un ? tr(", chưa đọc", ", unread") : "")}
                      onClick={() => openItem(it)}
                    >
                      <span className="u074-av" style={{ ["--g" as string]: it.state === "upcoming" ? "linear-gradient(140deg,#7DB4FF,#3D6BFF)" : "linear-gradient(140deg,#FFB547,#E8521F)" } as React.CSSProperties} aria-hidden="true">
                        <em>{it.state === "upcoming" ? "⏳" : "🎁"}</em>
                      </span>
                      <span className="u074-tx">
                        <b>{lead}</b>
                        <span> — {it.title}</span>
                        <small>{when(it)}</small>
                      </span>
                      <span className="u074-dot" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
};
