// Lucian UX/UI Prompt #043 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#043
import React, { FC, useEffect, useLayoutEffect, useRef, useState } from "react";
import "../css/ux/tokens.css";
import "../css/ux/u043.css";
import { tr } from "../i18n";

const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pad = (n: number) => (n < 10 ? "0" + n : String(n));

export interface Tile { key: string; title: string; sub?: string; img: string; onOpen: () => void }

/** Số trang lăn lên/xuống khi đổi trang */
const RollNum: FC<{ n: number }> = ({ n }) => {
  const [st, setSt] = useState<{ cur: number; prev: number | null; dir: number; go: boolean }>({ cur: n, prev: null, dir: 1, go: false });
  useLayoutEffect(() => {
    if (n === st.cur) return;
    if (reduced()) return setSt({ cur: n, prev: null, dir: 1, go: false });
    setSt({ cur: n, prev: st.cur, dir: n > st.cur ? 1 : -1, go: false });
    let r2 = 0;
    const r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(() => setSt((s) => ({ ...s, go: true })))));
    const t = window.setTimeout(() => setSt((s) => ({ ...s, prev: null })), 520);
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
      window.clearTimeout(t);
    };
  }, [n]);
  const moving = st.prev !== null;
  return (
    <span className="u043-num" style={{ ["--dir" as string]: st.dir } as React.CSSProperties} aria-hidden="true">
      {moving && <span className={"u043-old" + (st.go ? " roll" : "")}>{pad(st.prev! + 1)}</span>}
      <span className={moving && !st.go ? "u043-new from" : "u043-new"}>{pad(st.cur + 1)}</span>
    </span>
  );
};

/** Lưới ảnh 3×2 có thanh chuyển trang kéo giãn; ô ảnh lật sang trang mới lần lượt */
export const TilePager: FC<{ tiles: Tile[]; perPage?: number; kicker: string; title: string; label: string }> = ({ tiles, perPage = 6, kicker, title, label }) => {
  const total = Math.max(1, Math.ceil(tiles.length / perPage));
  const [page, setPage] = useState(0);
  const [slots, setSlots] = useState<number[]>(() => Array.from({ length: perPage }, (_, k) => k));
  const [moveCls, setMoveCls] = useState("");
  const [ind, setInd] = useState<{ l: number; r: number } | null>(null);
  const tileEls = useRef<(HTMLLIElement | null)[]>([]);
  const timers = useRef<number[]>([]);
  const track = useRef<HTMLDivElement>(null);

  // Danh sách đổi (đổi nhóm) thì về trang đầu, không hiệu ứng
  const sig = tiles.length + ":" + (tiles[0]?.key || "") + ":" + (tiles[tiles.length - 1]?.key || "");
  useEffect(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setPage(0);
    setSlots(Array.from({ length: perPage }, (_, k) => k));
  }, [sig, perPage]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const start = Math.max(0, Math.min(page - 2, total - 5));
  const nums = Array.from({ length: Math.min(5, total) }, (_, i) => start + i);

  const place = () => {
    const t = track.current;
    const el = t?.querySelector<HTMLButtonElement>('[aria-current="page"]');
    if (t && el) setInd({ l: el.offsetLeft, r: t.clientWidth - el.offsetLeft - el.offsetWidth });
  };
  useLayoutEffect(place, [page, total]);
  useEffect(() => {
    const ro = typeof ResizeObserver !== "undefined" && track.current ? new ResizeObserver(place) : null;
    if (ro && track.current) ro.observe(track.current);
    return () => ro?.disconnect();
  }, []);

  const go = (n: number, focus = false) => {
    if (n < 0 || n >= total || n === page) return;
    const dir = n > page ? 1 : -1;
    setMoveCls(dir > 0 ? "go-r" : "go-l");
    setPage(n);
    timers.current.forEach(clearTimeout);
    timers.current = [];
    const next = Array.from({ length: perPage }, (_, k) => n * perPage + k);
    if (focus) requestAnimationFrame(() => track.current?.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus());
    if (reduced()) {
      setSlots(next);
      return;
    }
    next.forEach((idx, k) => {
      const d = (dir > 0 ? k % 3 : 2 - (k % 3)) * 40 + (k > 2 ? 30 : 0);
      const el = tileEls.current[k];
      el?.getAnimations().forEach((a) => a.cancel());
      el?.animate(
        [
          { opacity: 1, transform: "none", easing: "ease-in" },
          { opacity: 0, transform: `translateX(${-dir * 18}px) scale(.92)`, offset: 0.25, easing: "steps(1, end)" },
          { opacity: 0, transform: `translateX(${dir * 26}px) scale(.92)`, offset: 0.26, easing: "cubic-bezier(.34,1.4,.64,1)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 640, delay: d },
      );
      timers.current.push(window.setTimeout(() => setSlots((s) => s.map((v, j) => (j === k ? idx : v))), d + 165));
    });
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") go(page + 1, true);
    else if (e.key === "ArrowLeft") go(page - 1, true);
    else return;
    e.preventDefault();
  };

  if (!tiles.length) return null;
  return (
    <section className="u043" aria-label={label}>
      <div className="u043-head">
        <div>
          <small>{kicker}</small>
          <b>{title}</b>
        </div>
        <div className="u043-count">
          <RollNum n={page} />
          <span className="u043-total">/ {pad(total)}</span>
          <span className="sr-only" aria-live="polite">{tr(`Trang ${page + 1} trên ${total}`, `Page ${page + 1} of ${total}`)}</span>
        </div>
      </div>
      <ul className="u043-grid">
        {slots.map((idx, k) => {
          const t = tiles[idx];
          return (
            <li key={k} ref={(el) => (tileEls.current[k] = el)} className={"u043-tile" + (t ? "" : " empty")} aria-hidden={t ? undefined : true}>
              {t && (
                <button type="button" onClick={t.onOpen} aria-label={t.title + (t.sub ? " · " + t.sub : "")}>
                  {t.img ? <img src={t.img} alt="" loading="lazy" onError={(e) => ((e.currentTarget as HTMLImageElement).style.visibility = "hidden")} /> : null}
                  <span className="u043-cap"><b>{t.title}</b>{t.sub && <i>{t.sub}</i>}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {total > 1 && (
        <nav className="u043-pager" aria-label={tr("Chuyển trang ảnh", "Photo pages")} onKeyDown={onKey}>
          <button type="button" className="u043-ar" aria-label={tr("Trang trước", "Previous page")} aria-disabled={page === 0} onClick={() => go(page - 1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </button>
          <div className="u043-track" ref={track}>
            <span className={"u043-ind " + moveCls} aria-hidden="true" style={ind ? ({ ["--l" as string]: ind.l + "px", ["--r" as string]: ind.r + "px" } as React.CSSProperties) : { opacity: 0 }} />
            {nums.map((n) => (
              <button key={n} type="button" className="u043-pg" aria-label={tr("Trang ", "Page ") + (n + 1)} aria-current={n === page ? "page" : undefined} tabIndex={n === page ? 0 : -1} onClick={() => go(n)}>
                {n + 1}
              </button>
            ))}
          </div>
          <button type="button" className="u043-ar" aria-label={tr("Trang sau", "Next page")} aria-disabled={page === total - 1} onClick={() => go(page + 1)}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        </nav>
      )}
    </section>
  );
};
