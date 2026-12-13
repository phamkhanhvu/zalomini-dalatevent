// Lucian UX/UI Prompt #039 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#039
import React, { FC, ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import "../css/ux/tokens.css";
import "../css/ux/u039.css";

const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export interface PillTab { id: string; label: string }

/** Thanh chọn dạng viên thuốc, có nền trượt theo tab đang chọn; phím mũi tên trái/phải, Home/End */
export const PillTabs: FC<{ tabs: PillTab[]; value: string; onChange: (id: string) => void; label: string; panelId?: string; idPrefix?: string }> = ({ tabs, value, onChange, label, panelId, idPrefix = "u039" }) => {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; w: number } | null>(null);
  const [ready, setReady] = useState(false);
  const idx = Math.max(0, tabs.findIndex((t) => t.id === value));

  const measure = () => {
    const el = box.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (el) setPos({ x: el.offsetLeft, w: el.offsetWidth });
  };
  useLayoutEffect(measure, [value, tabs.map((t) => t.id + t.label).join("|")]);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (ro && box.current) ro.observe(box.current);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => {
      cancelAnimationFrame(id);
      ro?.disconnect();
    };
  }, []);
  // Tab đang chọn luôn nằm trong vùng nhìn thấy khi thanh phải cuộn ngang (màn hẹp)
  useEffect(() => {
    const b = box.current;
    const el = b?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (!b || !el) return;
    const left = el.offsetLeft - 24;
    const right = el.offsetLeft + el.offsetWidth + 24 - b.clientWidth;
    const to = b.scrollLeft > left ? left : b.scrollLeft < right ? right : b.scrollLeft;
    if (to !== b.scrollLeft) b.scrollTo({ left: Math.max(0, to), behavior: reduced() ? "auto" : "smooth" });
  }, [value]);

  const onKey = (e: React.KeyboardEvent) => {
    let n = -1;
    if (e.key === "ArrowRight") n = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") n = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = tabs.length - 1;
    if (n < 0) return;
    e.preventDefault();
    onChange(tabs[n].id);
    box.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[n]?.focus();
  };

  return (
    <div className={"u039 u039-tabs" + (ready ? " ready" : "")} role="tablist" aria-label={label} ref={box} onKeyDown={onKey}>
      <span className="u039-pill" aria-hidden="true" style={pos ? ({ ["--x" as string]: pos.x + "px", ["--w" as string]: pos.w + "px" } as React.CSSProperties) : { opacity: 0 }} />
      {tabs.map((t, i) => (
        <button
          key={t.id}
          id={idPrefix + "-tab-" + t.id}
          type="button"
          role="tab"
          className="u039-tab"
          aria-selected={i === idx}
          aria-controls={panelId}
          tabIndex={i === idx ? 0 : -1}
          onClick={() => onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
};

export interface SlideRow { key: string; node: ReactNode }

/** Danh sách đổi theo tab: dòng mới trượt vào từ phía tab vừa chọn, dòng cũ trượt ra phía ngược lại */
export const SlideList: FC<{ index: number; rows: SlideRow[]; className?: string; id?: string; labelledBy?: string }> = ({ index, rows, className = "", id, labelledBy }) => {
  const prevIndex = useRef(index);
  const lastRows = useRef(rows);
  const [enter, setEnter] = useState(0);
  const [leaving, setLeaving] = useState<{ rows: SlideRow[]; dir: number; go: boolean } | null>(null);

  useLayoutEffect(() => {
    if (prevIndex.current === index) return;
    const dir = index > prevIndex.current ? 1 : -1;
    prevIndex.current = index;
    if (reduced()) {
      setLeaving(null);
      return;
    }
    setEnter(dir);
    setLeaving({ rows: lastRows.current, dir, go: false });
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        setEnter(0);
        setLeaving((l) => (l ? { ...l, go: true } : l));
      });
    });
    const t = window.setTimeout(() => setLeaving(null), 700);
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
      window.clearTimeout(t);
    };
  }, [index]);
  useEffect(() => {
    lastRows.current = rows;
  });

  return (
    <div className="u039 u039-panel">
      <ul
        className={className + (enter ? " u039-from" : "")}
        id={id}
        role="tabpanel"
        aria-labelledby={labelledBy}
        style={{ ["--dir" as string]: enter || 1 } as React.CSSProperties}
      >
        {rows.map((r, k) => (
          <li key={r.key} className="u039-row" style={{ ["--k" as string]: Math.min(k, 12) } as React.CSSProperties}>{r.node}</li>
        ))}
      </ul>
      {leaving && (
        <ul className={className + " u039-old" + (leaving.go ? " u039-out" : "")} aria-hidden="true" ref={(el) => el?.setAttribute("inert", "")} style={{ ["--dir" as string]: leaving.dir } as React.CSSProperties}>
          {leaving.rows.map((r, k) => (
            <li key={r.key} className="u039-row" style={{ ["--k" as string]: Math.min(k, 12) } as React.CSSProperties}>{r.node}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
