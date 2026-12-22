// Lucian UX/UI Prompt #311 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#311
import React, { FC, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import "../css/ux/tokens.css";
import "../css/ux/u311.css";
import { FESTIVAL } from "../data/festival";
import { getData } from "../data/store";
import { fetchPublicDeals } from "../platform/deals";
import { Deal, dealState, visibleDeals } from "../utils/deals";
import { afterConsent } from "../platform/consent";
import { dealsPopupPhase, onDealsPopupPhase } from "./deals-popup";
import { storage } from "../utils/device";
import { track } from "../platform/stats";
import { tr } from "../i18n";

/** Ngày khách bấm "Không hiện hôm nay" (giờ Việt Nam, YYYY-MM-DD); sang ngày khác thì hộp hiện lại */
const OFF_KEY = "de-evpop-off";
/** Đã hiện trong phiên trình duyệt này (bấm Đóng chỉ ẩn tới lần mở trình duyệt sau) */
const SESSION_KEY = "de-evpop-seen";
const vnDay = (t = Date.now()) => new Date(t + 7 * 3600e3).toISOString().slice(0, 10);
const dm = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);
const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const G = ["linear-gradient(150deg,#F97316,#E11D48)", "linear-gradient(150deg,#6366F1,#A855F7)", "linear-gradient(150deg,#0EA5E9,#14B8A6)"];

interface Slide {
  id: string;
  small: string;
  big: string;
  foot: string;
  tag?: string;
  to: string;
}

const sessionSeen = () => {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
};
const markSession = () => {
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    /* bỏ qua */
  }
};

/** Băng rôn thật: Festival Hoa, show sắp diễn gần nhất, ưu đãi đang áp dụng (cái nào không có thì bỏ) */
function buildSlides(deals: Deal[], now: number): Slide[] {
  const out: Slide[] = [];
  const today = vnDay(now);
  // 1. Festival Hoa Đà Lạt
  if (FESTIVAL.end && now < Date.parse(FESTIVAL.end)) {
    const label = tr(FESTIVAL.name + " " + FESTIVAL.edition.replace(/^lần thứ\s*/i, ""), FESTIVAL.name + " · " + FESTIVAL.editionShort);
    const before = FESTIVAL.opening && now < Date.parse(FESTIVAL.opening);
    out.push({
      id: "festival",
      small: label,
      big: before ? tr("Khai mạc " + dm(FESTIVAL.opening), "Opening " + dm(FESTIVAL.opening)) : tr("Đang diễn ra", "On now"),
      foot: before
        ? [FESTIVAL.opening.slice(11, 16), FESTIVAL.openingVenue].filter(Boolean).join(" · ")
        : tr("đến " + dm(FESTIVAL.end), "until " + dm(FESTIVAL.end)),
      tag: tr("Xem lịch chương trình", "See the programme"),
      to: "/chuong-trinh",
    });
  }
  // 2. Show sắp diễn gần nhất trong lịch show
  const next = getData()
    .shows.stages.filter((s) => s.kind === "dated")
    .flatMap((s) => s.items.filter((i) => i.date && i.date >= today).map((i) => ({ s, i })))
    .sort((a, b) => (a.i.date! + a.i.time).localeCompare(b.i.date! + b.i.time))[0];
  if (next) {
    out.push({
      id: "show",
      small: next.s.name,
      big: next.i.title,
      foot: [next.i.date === today ? tr("Hôm nay", "Today") : dm(next.i.date!), next.i.time, next.i.price].filter(Boolean).join(" · "),
      tag: tr("Xem lịch show", "See shows"),
      to: "/show",
    });
  }
  // 3. Ưu đãi đang áp dụng
  const deal = visibleDeals(deals, now).find((d) => dealState(d, now) === "active");
  if (deal) {
    out.push({
      id: "deal",
      small: deal.partner,
      big: deal.title,
      foot: deal.code ? tr("Mã", "Code") + ": " + deal.code : deal.summary || "",
      tag: tr("Xem ưu đãi", "See offer"),
      to: "/uu-dai?d=" + deal.id,
    });
  }
  return out;
}

const GiftIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="3.5" y="9" width="17" height="11.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M2.5 9h19v3.5h-19zM12 9v11.5M12 9c-1.5-4-6-4.5-6-1.8C6 9 12 9 12 9zm0 0c1.5-4 6-4.5 6-1.8C18 9 12 9 12 9z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

/**
 * Hộp sự kiện ở trang chủ: hiện sau khi khách chọn xong trong hộp cookie, và chỉ khi lần mở này
 * DalatEvent chưa hiện hộp mời thông báo hay hộp ưu đãi (deals-popup.tsx), để các hộp không chồng nhau.
 * Một lần mỗi phiên trình duyệt; "Không hiện hôm nay" thì tới ngày mai.
 */
export const EventPopup: FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const home = pathname === "/";
  const homeNow = useRef(home);
  homeNow.current = home;
  const [slides, setSlides] = useState<Slide[]>([]);
  const [off, setOff] = useState(false);
  const [cur, setCur] = useState(0);
  const [dragX, setDragX] = useState<number | null>(null);
  const [bump, setBump] = useState(false);
  const [tip, setTip] = useState(false);
  const [gxy, setGxy] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dock, setDock] = useState<Element | null>(null);
  const md = useRef<HTMLDivElement>(null);
  const gf = useRef<HTMLButtonElement>(null);
  const td = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; d: number } | null>(null);
  const moved = useRef(false);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const n = slides.length;
  const active = n > 0;

  // Chờ: đang ở trang chủ, hộp cookie đã chọn xong, DealsPopup xong mà không hiện gì
  useEffect(() => {
    if (!home || active || storage.get(OFF_KEY) === vnDay() || sessionSeen()) return;
    let live = true;
    let cancelConsent: () => void = () => undefined;
    let t = 0;
    let started = false;
    const tryOpen = () => {
      if (!live || started || dealsPopupPhase() !== "none") return;
      started = true;
      cancelConsent = afterConsent(() => {
        t = window.setTimeout(() => {
          fetchPublicDeals()
            .catch(() => [] as Deal[])
            .then((deals) => {
              if (!live || storage.get(OFF_KEY) === vnDay() || sessionSeen() || !homeNow.current) return;
              const list = buildSlides(deals, Date.now());
              if (!list.length) return;
              markSession();
              setCur(0);
              setOff(false);
              setSlides(list);
              track("event_popup", list.map((s) => s.id).join("+"));
            });
        }, 800);
      });
    };
    const offPhase = onDealsPopupPhase(tryOpen);
    tryOpen();
    return () => {
      live = false;
      offPhase();
      cancelConsent();
      window.clearTimeout(t);
    };
  }, [home, active]);

  // Tìm nút nổi bên phải (nút trợ lý) để đặt nút quà ngay trên nó, không chồng lên nhau
  useEffect(() => {
    if (!active || !home) return;
    setDock(document.querySelector(".fab-wrap") || document.querySelector(".u215-dock"));
  }, [active, home, pathname]);

  // Tự chuyển băng rôn sau 2,8 giây (không chạy khi giảm chuyển động hoặc đã thu hộp)
  useEffect(() => {
    if (!active || off || reduced() || n < 2 || dragX !== null || !home) return;
    const t = window.setTimeout(() => setCur((c) => (c + 1) % n), 2800);
    return () => window.clearTimeout(t);
  }, [active, off, cur, n, dragX, home]);

  // Mở hộp: đưa tiêu điểm vào hộp
  useEffect(() => {
    if (!active || off || !home) return;
    const t = window.setTimeout(() => td.current?.focus({ preventScroll: true }), reduced() ? 0 : 850);
    return () => window.clearTimeout(t);
  }, [active, off, home]);

  const go = useCallback((i: number) => setCur(((i % n) + n) % n), [n]);

  const hide = (today: boolean) => {
    if (off) return;
    if (today) storage.set(OFF_KEY, vnDay());
    const m = md.current?.getBoundingClientRect();
    const g = gf.current?.getBoundingClientRect();
    if (m && g) setGxy({ x: Math.round(g.left + g.width / 2 - (m.left + m.width / 2)), y: Math.round(g.top + g.height / 2 - (m.top + m.height / 2)) });
    setOff(true);
    track("event_popup_close", today ? "today" : "close");
    later(() => {
      setBump(false);
      requestAnimationFrame(() => setBump(true));
      gf.current?.focus({ preventScroll: true });
      if (today) {
        setTip(true);
        later(() => setTip(false), 2200);
      }
    }, reduced() ? 0 : 520);
  };
  const reopen = () => {
    setTip(false);
    setOff(false);
  };
  const openSlide = (s: Slide) => {
    track("event_popup_open", s.id);
    setOff(true);
    navigate(s.to);
  };

  // Phím: Esc thu hộp, mũi tên trái phải đổi băng rôn, Tab không ra khỏi hộp
  const onKey = (e: React.KeyboardEvent) => {
    if (off) return;
    if (e.key === "Escape") hide(false);
    else if (e.key === "ArrowRight") go(cur + 1);
    else if (e.key === "ArrowLeft") go(cur - 1);
    else if (e.key === "Tab" && md.current) {
      const f = Array.from(md.current.querySelectorAll<HTMLElement>("a[href]:not([tabindex='-1']),button:not([tabindex='-1'])"));
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  // Kéo băng rôn sang ngang: quá 40px thì đổi
  const onDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, d: 0 };
    moved.current = false;
    setDragX(0);
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* bỏ qua */
    }
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return;
    drag.current.d = e.clientX - drag.current.x;
    if (Math.abs(drag.current.d) > 6) moved.current = true;
    setDragX(drag.current.d);
  };
  const onUp = () => {
    if (!drag.current) return;
    const d = drag.current.d;
    drag.current = null;
    setDragX(null);
    if (d < -40) go(cur + 1);
    else if (d > 40) go(cur - 1);
  };

  if (!active || !home) return null;

  const trStyle: React.CSSProperties = {
    transition: dragX === null && !reduced() ? "transform .5s cubic-bezier(.3,1,.3,1)" : "none",
    transform: dragX === null ? `translateX(${-cur * 100}%)` : `translateX(calc(${-cur * 100}% + ${dragX.toFixed(1)}px))`,
  };

  const gift = (
    <div className={"u311 u311-gw" + (off ? " is-off" : "") + (dock ? "" : " is-alone")}>
      <button
        ref={gf}
        type="button"
        className={"u311-gf" + (bump ? " is-bump" : "")}
        aria-label={tr("Xem lại sự kiện", "Show events again")}
        tabIndex={off ? 0 : -1}
        aria-hidden={off ? undefined : "true"}
        onClick={reopen}
        onAnimationEnd={() => setBump(false)}
      >
        <GiftIcon />
      </button>
      {off && !tip && (
        <button type="button" className="u311-lb" onClick={() => navigate("/uu-dai")}>
          {tr("Ở đâu đang giảm giá?", "Where are the deals?")}
        </button>
      )}
      <div className={"u311-tt" + (tip ? " is-on" : "")} role="status">
        {tip ? tr("Hẹn gặp lại ngày mai", "See you tomorrow") : ""}
      </div>
    </div>
  );

  return (
    <>
      {createPortal(
        <div className={"u311 u311-ly" + (off ? " is-off" : "")} onKeyDown={onKey}>
          <div className="u311-dim" aria-hidden="true" onClick={() => hide(false)} />
          <div className="u311-ct">
            <div
              ref={md}
              className="u311-md"
              role="dialog"
              aria-modal={off ? undefined : "true"}
              aria-label={tr("Sự kiện nổi bật", "Featured events")}
              aria-hidden={off ? "true" : undefined}
              style={{ ["--gx" as string]: gxy.x + "px", ["--gy" as string]: gxy.y + "px" }}
            >
              <div className="u311-vp" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
                <div className="u311-tr" style={trStyle}>
                  {slides.map((s, i) => (
                    <a
                      key={s.id}
                      className="u311-sl"
                      href={"#" + s.to}
                      style={{ background: G[i % G.length] }}
                      tabIndex={!off && i === cur ? 0 : -1}
                      aria-hidden={i === cur ? undefined : "true"}
                      draggable={false}
                      onClick={(e) => {
                        e.preventDefault();
                        if (moved.current) return;
                        openSlide(s);
                      }}
                    >
                      <small>{s.small}</small>
                      <b>{s.big}</b>
                      {s.foot && <span>{s.foot}</span>}
                      {s.tag && <em>{s.tag} ›</em>}
                    </a>
                  ))}
                </div>
                {n > 1 && (
                  <span className="u311-pn" aria-live="polite">
                    {cur + 1} / {n}
                  </span>
                )}
                {n > 1 && (
                  <div className="u311-dt" aria-hidden="true">
                    {slides.map((s, i) => (
                      <i key={s.id} className={i === cur ? "is-on" : undefined} />
                    ))}
                  </div>
                )}
              </div>
              <div className="u311-ft">
                <button ref={td} type="button" tabIndex={off ? -1 : 0} onClick={() => hide(true)}>
                  {tr("Không hiện hôm nay", "Don’t show today")}
                </button>
                <button type="button" tabIndex={off ? -1 : 0} onClick={() => hide(false)}>
                  {tr("Đóng", "Close")}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
      {createPortal(gift, dock || document.body)}
    </>
  );
};
