// Lucian UX/UI Prompt #298 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#298
import React, { FC, useEffect, useRef, useState } from "react";
import { Deal, remaining } from "../utils/deals";
import { vnDayMonth } from "../utils/agenda";
import { dealPercent, isPublicCode } from "./coupon-check";
import { track } from "../platform/stats";
import { tr } from "../i18n";
import "../css/ux/tokens.css";
import "../css/ux/u298.css";

const pad = (n: number) => (n < 10 ? "0" : "") + n;
/** Thời gian còn lại đến hạn ưu đãi: dưới một ngày ghi giờ:phút:giây, xa hơn thì thêm số ngày */
export const leftLabel = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400), clock = pad(Math.floor((s % 86400) / 3600)) + ":" + pad(Math.floor((s % 3600) / 60)) + ":" + pad(s % 60);
  return d > 0 ? d + tr(" ngày ", "d ") + clock : clock;
};

/** Vé xé dưới mỗi ưu đãi đang áp dụng. Mã đã công bố thì xé ra là thấy mã và chép được;
 *  mã riêng từng khách thì nút Lấy mở trang ưu đãi để đổi như cũ (không lộ mã, không tự trừ lượt). */
export const TearCoupon: FC<{ deal: Deal; onOpen: (d: Deal) => void }> = ({ deal, onOpen }) => {
  const pub = isPublicCode(deal);
  const [got, setGot] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState(false);
  const [now, setNow] = useState(Date.now());
  const cp = useRef<HTMLButtonElement>(null);
  const nTimer = useRef(0);
  const hasEnd = Number.isFinite(deal.endAt) && deal.endAt > 0;
  useEffect(() => {
    if (!hasEnd) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [hasEnd]);
  useEffect(() => () => window.clearTimeout(nTimer.current), []);
  const rm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const off = dealPercent(deal);

  const get = () => {
    if (!pub) { onOpen(deal); return; }
    track("deal_code", deal.id);
    setGot(true);
    window.setTimeout(() => cp.current?.focus({ preventScroll: true }), rm() ? 0 : 500);
  };
  const copy = () => {
    try { navigator.clipboard?.writeText(deal.code).catch(() => undefined); } catch (e) { /* trình duyệt không cho chép */ }
    setCopied(true);
    setNote(true);
    window.clearTimeout(nTimer.current);
    nTimer.current = window.setTimeout(() => setNote(false), 2600);
  };

  return (
    <div className={"u298" + (got ? " is-got" : "") + (hasEnd ? "" : " no-tm")}>
      {hasEnd && <div className="u298-tm">{tr("Còn", "Ends in")}<b>{leftLabel(deal.endAt - now)}</b></div>}
      <div className="u298-tk">
        <div className="u298-mn">
          <small>{deal.partner}</small>
          {off ? <b>{off}%<em>{tr("GIẢM", "OFF")}</em></b> : <b className="is-word">{tr("Ưu đãi", "Offer")}</b>}
          <p>{tr("Còn ", "")}{remaining(deal)}/{deal.limit}{tr(" lượt", " left")}{hasEnd ? tr(" · đến ", " · until ") + vnDayMonth(deal.endAt) : ""}</p>
          {pub && (
            <div className="u298-cd" aria-hidden={!got}>
              <small>{tr("Mã ưu đãi", "Offer code")}</small>
              <div className="u298-cr">
                <code>{deal.code}</code>
                <button ref={cp} type="button" className="u298-cp" aria-label={tr("Chép mã ưu đãi", "Copy offer code")} tabIndex={got ? 0 : -1} onClick={copy}>
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    {copied ? (
                      <path d="M2.5 6.5l2.3 2.3L9.5 3.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    ) : (
                      <>
                        <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
                        <path d="M2 8V2.8C2 2.4 2.4 2 2.8 2H8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                      </>
                    )}
                  </svg>
                  <span>{copied ? tr("Đã chép", "Copied") : tr("Chép", "Copy")}</span>
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="u298-st">
          <button type="button" className="u298-gt" tabIndex={got ? -1 : 0} onClick={get} aria-label={pub ? tr("Lấy mã ưu đãi của ", "Get the offer code from ") + deal.partner : tr("Mở ưu đãi của ", "Open the offer from ") + deal.partner + tr(" để lấy mã khi ở quầy", " to get your code at the counter")}>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v10M5.5 9l4.5 4.5L14.5 9M4 16.5h12" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {tr("Lấy", "Get")}
          </button>
        </div>
      </div>
      <div className={"u298-nt" + (note ? " is-on" : "")} role="status">
        <i aria-hidden="true" />
        <span>{note ? tr("Đã chép mã · nhập mã khi đặt vé tại ", "Code copied · enter it when booking with ") + deal.partner : ""}</span>
      </div>
    </div>
  );
};
