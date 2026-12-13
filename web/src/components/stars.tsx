// Lucian UX/UI Prompt #016 (RateStars) · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#016
import React, { FC, useEffect, useId, useRef, useState } from "react";
import { useSnackbar } from "../ui";
import { openAccount } from "./account-panel";
import { myStars, onRatings, rate, ratingOf } from "../platform/ratings";
import { getAccount } from "../platform/account";
import { tr } from "../i18n";
import "../css/ux/tokens.css";
import "../css/ux/u016.css";

/** Điểm trung bình gọn, ví dụ "★ 4,6 (12)" */
export const RatingBadge: FC<{ id: string }> = ({ id }) => {
  const [, force] = useState(0);
  useEffect(() => onRatings(() => force((n) => n + 1)), []);
  const r = ratingOf(id);
  if (!r) return null;
  return (
    <span className="rt-badge" aria-label={tr(`${r.avg.toFixed(1)} trên 5 sao, ${r.count} lượt`, `${r.avg.toFixed(1)} out of 5, ${r.count} ratings`)}>
      ★ {r.avg.toFixed(1).replace(".", tr(",", "."))} <i>({r.count})</i>
    </span>
  );
};

const STAR = "M26 4.5l6.4 13.2 14.4 2-10.5 10.1 2.6 14.3L26 37.3l-12.9 6.8 2.6-14.3L5.2 19.7l14.4-2z";
const COLORS = ["var(--ux-ink-3)", "#E5484D", "#F07A3E", "#E8A317", "#2FB37A", "#7B61FF"];
const words = () => [tr("Chạm để chấm sao", "Tap a star to rate"), tr("Tệ", "Poor"), tr("Tạm được", "Fair"), tr("Ổn", "Good"), tr("Tốt", "Great"), tr("Tuyệt vời", "Excellent")];
const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Hàng 5 sao để khách chấm, theo mẫu #016: sao bật lên có tia sáng, điểm và chữ mức độ đổi theo.
 * Vẫn lưu bằng rate() như trước: chưa đăng nhập thì mở khung đăng nhập, lỗi thì trả về số sao cũ.
 */
export const RateStars: FC<{ id: string }> = ({ id }) => {
  const { openSnackbar } = useSnackbar();
  const gid = "u016g" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const [mine, setMine] = useState(0);
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState(0);
  const [lit, setLit] = useState(0);
  const [from, setFrom] = useState(0);
  const [roll, setRoll] = useState<{ cur: number; old: number | null }>({ cur: 0, old: null });
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  useEffect(() => {
    if (getAccount().status === "in") myStars(id).then((n) => { setMine(n); setLit(n); setRoll({ cur: n, old: null }); });
  }, [id]);

  /** Bật sao lần lượt từ số cũ tới số mới, giữ nhịp 70ms của mẫu gốc */
  const show = (n: number, popIt: boolean) => {
    const was = lit;
    setFrom(was);
    setLit(n);
    if (roll.cur !== n) {
      setRoll({ cur: n, old: roll.cur });
      later(() => setRoll((r) => (r.cur === n ? { cur: n, old: null } : r)), 500);
    }
    if (popIt && n > 0) {
      const wait = reduced() ? 0 : Math.max(0, n - was - 1) * 70;
      setPop(0);
      later(() => setPop(n), wait);
      later(() => setPop((p) => (p === n ? 0 : p)), wait + 600);
    }
  };

  const commit = async (n: number) => {
    if (busy || n < 1 || n > 5) return;
    const prev = mine;
    setMine(n);
    show(n, true);
    setBusy(true);
    const r = await rate(id, n);
    setBusy(false);
    if (r === "ok") {
      openSnackbar({ text: tr("Cảm ơn bạn đã chấm " + n + " sao", "Thanks for rating " + n + " stars"), type: "success", duration: 2000 });
      return;
    }
    setMine(prev);
    show(prev, false);
    if (r === "signin") openAccount();
    else openSnackbar({ text: tr("Chưa chấm được, hãy thử lại", "Couldn't save, please try again"), duration: 2500 });
  };

  const view = hover || mine;
  const W = words();
  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    let n = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") n = Math.min(5, (mine || 0) + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") n = Math.max(1, (mine || 1) - 1);
    else if (e.key === "End") n = 5;
    else if (e.key === "Home") n = 1;
    else if (/^[1-5]$/.test(e.key)) n = Number(e.key);
    if (n < 0) return;
    e.preventDefault();
    if (n !== mine) commit(n);
  };

  return (
    <div className="u016" style={{ "--c": COLORS[view] } as React.CSSProperties}>
      <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFD66B" />
            <stop offset=".55" stopColor="#FFAA2C" />
            <stop offset="1" stopColor="#FF7A45" />
          </linearGradient>
        </defs>
      </svg>
      <div className="u016-top">
        <span className="u016-q">{mine ? tr("Bạn chấm", "Your rating") : tr("Chấm sao", "Rate")}</span>
        <span className="u016-score">{view ? view.toFixed(1).replace(".", tr(",", ".")) : "–"}</span>
        <span className="u016-word" aria-hidden="true">
          {roll.old !== null && <span key={"o" + roll.old + "-" + roll.cur} className="is-old">{W[roll.old]}</span>}
          <span key={"c" + roll.cur} className={roll.old !== null ? "is-new" : ""}>{W[hover || roll.cur]}</span>
        </span>
      </div>
      <div
        className={"u016-stars" + (busy ? " is-busy" : "")}
        role="slider"
        tabIndex={0}
        aria-label={tr("Chấm sao địa điểm này", "Rate this place")}
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={mine || undefined}
        aria-valuetext={mine ? tr(mine + " trên 5 sao, " + W[mine], mine + " out of 5, " + W[mine]) : tr("Chưa chấm", "Not rated")}
        aria-disabled={busy || undefined}
        onKeyDown={onKey}
        onPointerLeave={() => setHover(0)}
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const on = n <= lit;
          const pre = hover > 0 && n <= hover && n > lit;
          const delay = reduced() || n <= from || !on ? 0 : (n - from - 1) * 70;
          return (
            <button
              key={n}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className={"u016-s" + (on ? " is-on" : "") + (pre ? " is-pre" : "") + (pop === n ? " is-pop" : "")}
              onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(n); }}
              onClick={() => commit(n)}
              disabled={busy}
            >
              <svg viewBox="0 0 52 52">
                <path className="bg" d={STAR} />
                <path className="fg" d={STAR} fill={"url(#" + gid + ")"} style={{ transitionDelay: delay + "ms" }} />
              </svg>
              <span className="u016-sp" aria-hidden="true">{[0, 1, 2, 3, 4].map((k) => <i key={k} style={{ "--a": k * 72 + "deg" } as React.CSSProperties} />)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
