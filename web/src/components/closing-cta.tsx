// Lucian UX/UI Prompt #211 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#211
import React, { FC, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import "../css/ux/tokens.css";
import "../css/ux/u211.css";
import { PROGRAMS } from "../data/festival";
import { IS_NATIVE, openUrl } from "../utils/device";
import { track } from "../platform/stats";
import { tr } from "../i18n";

/** Trang App Store của DalatEvent (Google Play chưa công khai nên chưa có nút) */
export const APP_STORE_URL = "https://apps.apple.com/app/apple-store/id6838873847?pt=129863953&ct=web_app&mt=8";

const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const Check = () => (
  <svg viewBox="0 0 11 11" aria-hidden="true">
    <path d="M2.2 5.8l2 2L8.8 3.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Lời mời tải app ở cuối trang chủ (chỉ trên web; trong app thì không hiện) */
export const ClosingCta: FC = () => {
  const navigate = useNavigate();
  const [st, setSt] = useState<"idle" | "load" | "done">("idle");
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  if (IS_NATIVE) return null;
  const n = PROGRAMS.length;

  const go = () => {
    if (st !== "idle") return;
    // Mở App Store ngay trong lúc bấm (mở trễ thì trình duyệt chặn cửa sổ mới), rồi mới chạy hiệu ứng
    openUrl(APP_STORE_URL);
    track("app_store", "home_cta");
    setSt("load");
    timers.current.push(
      window.setTimeout(() => setSt("done"), reduced() ? 200 : 1300),
      // Một lúc sau trở lại như cũ để bấm lại được
      window.setTimeout(() => setSt("idle"), (reduced() ? 200 : 1300) + 6000),
    );
  };

  return (
    <section className={"u211" + (st === "load" ? " is-load" : st === "done" ? " is-done" : "")} aria-labelledby="u211-h">
      <span className="u211-bm" aria-hidden="true" />
      {n > 0 && (
        <span className="u211-tg">
          <em aria-hidden="true" />
          <span>
            <b>{n}</b> {tr("chương trình Festival Hoa trong lịch", "Flower Festival programmes in the guide")}
          </span>
        </span>
      )}
      <h2 className="u211-h" id="u211-h">
        {tr("Mang lịch Đà Lạt theo bạn,", "Take Da Lat’s calendar with you,")}
        <br />
        <span className="u211-gr">{tr("tải app DalatEvent", "get the DalatEvent app")}</span>
      </h2>
      <p className="u211-p">
        {tr(
          "Lịch Festival Hoa, show diễn, ưu đãi và thông báo khi có thay đổi, ngay trên iPhone của bạn.",
          "The Flower Festival schedule, live shows, offers and alerts when plans change, right on your iPhone.",
        )}
      </p>
      <div className="u211-row">
        <button type="button" className="u211-bt" onClick={go} aria-disabled={st !== "idle" ? "true" : undefined}>
          <span className="u211-wv" aria-hidden="true" />
          <span className="u211-in">
            <span className="u211-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <svg className="u211-ck" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <svg className="u211-ap" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.5-1-2.5-3.9zM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z" />
            </svg>
            <span className="u211-lb">{st === "done" ? tr("Đang mở App Store", "Opening the App Store") : tr("Tải trên App Store", "Download on the App Store")}</span>
            <svg className="u211-ar" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 7h8M7.5 3.5 11 7l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
        <button type="button" className="u211-gh" onClick={() => navigate("/chuong-trinh")}>
          {tr("Xem chương trình", "See the programme")}
        </button>
      </div>
      <div className="u211-ns" aria-live="polite">
        {st === "done" ? (
          <span>{tr("Đã mở App Store trong tab mới", "The App Store opened in a new tab")}</span>
        ) : (
          <>
            <span>
              <Check />
              {tr("Miễn phí", "Free")}
            </span>
            <span>
              <Check />
              {tr("iPhone, iOS 15 trở lên", "iPhone, iOS 15 or later")}
            </span>
          </>
        )}
      </div>
    </section>
  );
};
