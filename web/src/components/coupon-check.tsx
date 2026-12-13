// Lucian UX/UI Prompt #445 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#445
import React, { FC, useEffect, useMemo, useRef, useState } from "react";
import { Deal, dealState, remaining } from "../utils/deals";
import { vnDayMonth } from "../utils/agenda";
import { tr } from "../i18n";
import "../css/ux/tokens.css";
import "../css/ux/u445.css";

/** Phần trăm giảm ghi trong tên hoặc mô tả ưu đãi ("Giảm 10% ..."); không có thì trả 0 */
export const dealPercent = (d: Deal): number => {
  const m = /(\d{1,2})\s?%/.exec(d.title + " " + d.summary);
  return m ? Number(m[1]) : 0;
};
/** Mã đối tác đã được công bố trong mô tả hoặc điều kiện (không lộ mã chỉ hiện sau khi khách lấy ưu đãi) */
export const isPublicCode = (d: Deal) => !!d.code && (d.summary + " " + d.terms).toUpperCase().includes(d.code.toUpperCase());

/** Ưu đãi đang chạy có mã đã công bố, dùng làm vé mẫu; không có thì trang không hiện ô kiểm tra mã */
export const couponDeal = (deals: Deal[], now = Date.now()) => deals.find((d) => isPublicCode(d) && dealState(d, now) === "active") || null;

/** Ô kiểm tra mã ưu đãi trên trang Dalat Deals: dùng mã thật của đối tác, không có giá mẫu */
export const CouponCheck: FC<{ deals: Deal[]; onOpen: (d: Deal) => void }> = ({ deals, onOpen }) => {
  const now = Date.now();
  const coded = useMemo(() => deals.filter((d) => d.code), [deals]);
  const shown = useMemo(() => couponDeal(coded, now), [coded]);
  const [deal, setDeal] = useState<Deal | null>(null);
  const [code, setCode] = useState("");
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [act, setAct] = useState(false);
  const [live, setLive] = useState("");
  const [pct, setPct] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const fd = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const raf = useRef(0);
  const timer = useRef(0);
  useEffect(() => () => { cancelAnimationFrame(raf.current); clearTimeout(timer.current); }, []);
  const d = deal || shown;
  if (!d) return null;
  const off = dealPercent(d);
  const rm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Số chạy từ 100% xuống phần còn phải trả (giữ thời lượng và đường cong của mẫu gốc)
  const roll = (o: number) => {
    cancelAnimationFrame(raf.current);
    const t0 = performance.now() + 150, dur = rm() ? 0 : 700;
    const step = (t: number) => {
      const k = dur ? Math.max(0, Math.min(1, (t - t0) / dur)) : 1, e = 1 - Math.pow(1 - k, 3);
      setPct(100 - o * e);
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    step(performance.now());
  };
  const thud = () => {
    const r = root.current;
    if (!r) return;
    r.classList.remove("is-thud"); void r.offsetWidth; r.classList.add("is-thud");
  };
  const shake = () => {
    const f = fd.current;
    if (!f) return;
    f.classList.remove("is-shake"); void f.offsetWidth; f.classList.add("is-shake");
  };
  const apply = () => {
    if (busy) return;
    if (on) {
      setOn(false); setCode(""); setLive(tr("Đã bỏ mã", "Code removed"));
      input.current?.focus({ preventScroll: true });
      return;
    }
    const c = code.trim().toUpperCase();
    if (!c) { input.current?.focus({ preventScroll: true }); return; }
    setBusy(true);
    timer.current = window.setTimeout(() => {
      setBusy(false);
      const hit = coded.find((x) => x.code.toUpperCase() === c);
      const st = hit ? dealState(hit, Date.now()) : "hidden";
      if (hit && st === "active") {
        setDeal(hit); setErr(""); setOn(true); setAct(false); thud(); roll(dealPercent(hit));
        setLive(tr("Mã hợp lệ: ", "Valid code: ") + hit.title);
        return;
      }
      setErr(!hit ? tr("Mã này không có trong ưu đãi đang chạy", "This code isn't part of any current offer") : st === "upcoming" ? tr("Ưu đãi của mã này chưa mở", "This code's offer hasn't opened yet") : st === "soldout" ? tr("Ưu đãi của mã này đã hết lượt", "This code's offer is all used") : tr("Ưu đãi của mã này đã kết thúc", "This code's offer has ended"));
      shake();
    }, rm() ? 150 : 600);
  };
  const valid = tr("Đến ", "Until ") + vnDayMonth(d.endAt) + "." + new Date(d.endAt + 7 * 3600000).getUTCFullYear() + tr(" · còn ", " · ") + remaining(d) + tr(" lượt", " left");

  return (
    <div ref={root} className={"u445" + (on ? " is-on" : "")}>
      <div className="u445-tk">
        <div className="u445-l" aria-hidden="true">{off ? <><b>{off}%</b><small>{tr("GIẢM", "OFF")}</small></> : <><b>{tr("MÃ", "CODE")}</b><small>{tr("ƯU ĐÃI", "OFFER")}</small></>}</div>
        <div className="u445-r"><b>{d.partner}</b><small>{valid}</small>{(on || isPublicCode(d)) && <code>{d.code}</code>}</div>
        <span className="u445-stamp" aria-hidden="true">{tr("Hợp lệ", "Valid")}</span>
      </div>
      {off > 0 && (
        <div className="u445-pr">
          <span className="u445-old">{tr("100% giá vé", "100% of price")}</span>
          <span className="u445-new" aria-hidden={on ? "false" : "true"}>{tr("Còn ", "Pay ") + Math.round(on ? pct : 100 - off) + "%"}</span>
        </div>
      )}
      <div ref={fd} className={"u445-fd" + (err ? " is-err" : "")}>
        <input
          ref={input}
          className={"u445-in" + (act ? " is-act" : "")}
          type="text"
          aria-label={tr("Mã ưu đãi", "Offer code")}
          placeholder={tr("Nhập mã ưu đãi", "Enter an offer code")}
          autoComplete="off"
          spellCheck={false}
          autoCapitalize="characters"
          maxLength={40}
          value={code}
          readOnly={on}
          onChange={(e) => { setCode(e.target.value.toUpperCase().replace(/\s/g, "")); setAct(true); if (err) setErr(""); }}
          onBlur={() => setAct(false)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); apply(); } }}
        />
        <button type="button" className="u445-ap" onClick={apply}>{busy ? <i aria-hidden="true" /> : on ? tr("Bỏ", "Remove") : tr("Kiểm tra", "Check")}</button>
      </div>
      <p className={"u445-msg" + (err || on ? " is-on" : "") + (on ? " is-ok" : "")} aria-live="polite">{on ? tr("Mã dùng được khi đặt vé tại ", "Use it when booking with ") + d.partner : err}</p>
      {on && <button type="button" className="btn btn-line u445-go" onClick={() => onOpen(d)}>{tr("Xem ưu đãi", "See the offer")}</button>}
      <p className="u445-live" role="status">{live}</p>
    </div>
  );
};
