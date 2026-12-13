// Lucian UX/UI Prompt #225 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#225
import React, { FC, useEffect, useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { consentChoice, saveConsent, setConsentBannerUp } from "../platform/consent";
import { IS_NATIVE } from "../utils/device";
import { tr } from "../i18n";
import "../css/ux/tokens.css";
import "../css/ux/u225.css";

/** Trang không hiện hộp cookie: khung nhúng ở web đối tác và trang quản trị */
const SKIP = ["/nhung", "/quan-tri"];
const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const Cookie: FC<{ id: string; bite: boolean; hidden?: boolean }> = ({ id, bite, hidden }) => (
  <svg viewBox="0 0 44 44" aria-hidden={hidden ? "true" : undefined}>
    <defs>
      <mask id={id} className="u225-bt">
        <rect width="44" height="44" fill="#fff" />
        {bite && (
          <>
            <circle className="b" cx="38" cy="7" r="9" fill="#000" />
            <circle className="b" cx="42" cy="17" r="6" fill="#000" />
            <circle className="b" cx="30" cy="2" r="6" fill="#000" />
          </>
        )}
      </mask>
    </defs>
    <g mask={`url(#${id})`}>
      <circle cx="22" cy="22" r="19" fill="#F2B866" />
      <circle cx="22" cy="22" r="19" fill="none" stroke="#D97706" strokeWidth="2" />
      <circle cx="15" cy="16" r="3" fill="#78350F" />
      <circle cx="26" cy="27" r="3.2" fill="#78350F" />
      <circle cx="14" cy="29" r="2.2" fill="#78350F" />
      <circle cx="29" cy="15" r="2" fill="#78350F" />
    </g>
  </svg>
);

/**
 * Hộp cookie: chỉ liệt kê những gì DalatEvent thật sự lưu và gửi.
 * Cần thiết (luôn bật), Thống kê (đếm ẩn danh, platform/stats.ts), Tiếp thị (Meta Pixel trên trang /app).
 * Chưa chọn thì mọi thứ chạy như chính sách quyền riêng tư hiện có; tắt công tắc rồi lưu là ngừng thật.
 * Chỉ có trên website; trong app cài trên máy không có cookie, không có Pixel nên không hiện.
 */
export const Consent: FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const first = useRef(consentChoice());
  const [cls, setCls] = useState<{ on: boolean; x: boolean; bite: boolean; done: boolean; fab: boolean }>({ on: false, x: false, bite: false, done: false, fab: !!first.current });
  const [on, setOn] = useState<[boolean, boolean, boolean]>([true, first.current ? first.current.a : true, first.current ? first.current.m : true]);
  const sw = useRef<(HTMLButtonElement | null)[]>([]);
  const fab = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  // Chưa chọn lần nào: hộp nổi lên sau 600 ms như bản gốc
  useEffect(() => {
    if (first.current || IS_NATIVE) return;
    setConsentBannerUp(true);
    later(() => setCls((c) => ({ ...c, on: true })), reduced() ? 0 : 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (IS_NATIVE || SKIP.includes(pathname)) return null;

  const done = (a: boolean, m: boolean) => {
    saveConsent(a, m);
    setCls((c) => ({ ...c, bite: false }));
    requestAnimationFrame(() => setCls((c) => ({ ...c, bite: true, done: true })));
    later(() => {
      setCls({ on: false, x: false, bite: true, done: false, fab: true });
      requestAnimationFrame(() => {
        fab.current?.focus({ preventScroll: true });
      });
    }, reduced() ? 0 : 1050);
  };
  const rows: [string, string, boolean][] = [
    [tr("Cần thiết", "Essential"), tr("Giữ đăng nhập, ngôn ngữ, lịch trình đã lưu và ưu đãi đã xem trên máy bạn", "Keeps you signed in and remembers your language, saved plan and offers seen"), true],
    [tr("Thống kê", "Analytics"), tr("Đếm ẩn danh số lần mở trang, bấm nút; không mã người dùng, không vị trí", "Anonymous counts of page opens and taps; no user ID, no location"), false],
    [tr("Tiếp thị", "Marketing"), tr("Meta Pixel, chỉ ở trang tải app dalatevent.com/app", "Meta Pixel, only on the app page dalatevent.com/app"), false],
  ];
  const k = ["u225", cls.on && "is-on", cls.x && "is-x", cls.bite && "is-bite", cls.done && "is-done", cls.fab && "is-fab"].filter(Boolean).join(" ");
  const showBanner = cls.on || cls.done;
  return (
    <div className={k}>
      <div className="u225-bn" role="dialog" aria-label={tr("Lựa chọn cookie", "Cookie choices")} aria-hidden={!showBanner ? "true" : undefined}>
        <div className="u225-tp">
          <span className="u225-ck" aria-hidden="true">
            <Cookie id={uid + "a"} bite />
            <i className="u225-cr" />
            <i className="u225-cr" />
            <i className="u225-cr" />
          </span>
          <div className="u225-tx">
            <b>{tr("DalatEvent lưu gì trên máy bạn?", "What does DalatEvent keep on your device?")}</b>
            <span>
              {tr("Chỉ để trang dễ dùng hơn và biết tính năng nào hữu ích. ", "Only to make the site easier to use and learn which features help. ")}
              <a href="#/quyen-rieng-tu" onClick={(e) => { e.preventDefault(); navigate("/quyen-rieng-tu"); }} tabIndex={showBanner ? 0 : -1}>{tr("Quyền riêng tư", "Privacy")}</a>
            </span>
          </div>
        </div>
        <div className="u225-ex">
          <div className="u225-ls">
            {rows.map(([name, desc, locked], i) => (
              <div className="u225-rw" key={i}>
                <div>
                  <b>{name}</b>
                  <small>{desc}</small>
                </div>
                {locked && <em>{tr("Luôn bật", "Always on")}</em>}
                <button
                  type="button"
                  className="u225-sw"
                  role="switch"
                  aria-label={name}
                  aria-checked={on[i]}
                  disabled={locked}
                  tabIndex={cls.x && showBanner ? 0 : -1}
                  ref={(el) => (sw.current[i] = el)}
                  onClick={() => setOn((o) => o.map((v, j) => (j === i ? !v : v)) as [boolean, boolean, boolean])}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="u225-bs">
          <button type="button" className="u225-set" tabIndex={showBanner ? 0 : -1} onClick={() => { setCls((c) => ({ ...c, x: true })); requestAnimationFrame(() => sw.current[1]?.focus({ preventScroll: true })); }}>{tr("Tùy chỉnh", "Settings")}</button>
          <button type="button" className="u225-sv" tabIndex={showBanner ? 0 : -1} onClick={() => done(on[1], on[2])}>{tr("Lưu lựa chọn", "Save choices")}</button>
          <button type="button" className="u225-all" tabIndex={showBanner ? 0 : -1} onClick={() => { setOn([true, true, true]); done(true, true); }}>{tr("Đồng ý tất cả", "Accept all")}</button>
        </div>
      </div>
      <button
        type="button"
        className="u225-fab"
        ref={fab}
        aria-label={tr("Mở lại lựa chọn cookie", "Reopen cookie settings")}
        tabIndex={cls.fab ? 0 : -1}
        aria-hidden={cls.fab ? undefined : "true"}
        onClick={() => {
          const c = consentChoice();
          if (c) setOn([true, c.a, c.m]);
          setCls({ on: true, x: true, bite: false, done: false, fab: false });
          later(() => sw.current[1]?.focus({ preventScroll: true }), 300);
        }}
      >
        <Cookie id={uid + "b"} bite={false} hidden />
      </button>
    </div>
  );
};
