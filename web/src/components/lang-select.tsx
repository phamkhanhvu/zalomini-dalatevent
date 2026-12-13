// Lucian UX/UI Prompt #031 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#031
import React, { FC, KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import "../css/ux/tokens.css";
import "../css/ux/u031.css";
import { lang, Lang, setLang, subscribeLang, tr } from "../i18n";

export type SelectOption = { value: string; label: string; sub?: string; badge?: string; color?: string };

const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Bỏ dấu để gõ "da" vẫn nhảy tới "Đà Lạt" */
const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

const Car = () => <svg className="u031-car" viewBox="0 0 18 18" aria-hidden="true"><path d="M4.5 7l4.5 4.5L13.5 7" /></svg>;
const Ck = () => <svg className="u031-ck" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9.5l3.5 3.5L14 6" /></svg>;

/**
 * Ô chọn thay cho <select>: bấm để mở danh sách ngay bên dưới, có dấu tick ở giá trị
 * đang chọn; phím mũi tên di vạch sáng, gõ chữ cái để nhảy tới mục bắt đầu bằng chữ đó.
 */
export const Select: FC<{
  value: string;
  options: SelectOption[];
  onChange: (v: string) => void;
  label?: string;
  ariaLabel?: string;
  compact?: boolean;
  className?: string;
}> = ({ value, options, onChange, label, ariaLabel, compact, className }) => {
  const uid = "u031-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const selIdx = Math.max(0, options.findIndex((o) => o.value === value));
  const [open, setOpen] = useState(false);
  const [act, setAct] = useState(selIdx);
  const root = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const vRef = useRef<HTMLSpanElement>(null);
  const typed = useRef(""), tt = useRef(0);
  const cur = options[selIdx];
  const long = options.length > 6;

  useEffect(() => () => clearTimeout(tt.current), []);
  // Bấm ra ngoài thì đóng
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [open]);
  // Danh sách dài: giữ mục đang sáng trong khung nhìn
  useEffect(() => {
    if (!open || !long || !list.current) return;
    const li = list.current.querySelector<HTMLElement>("#" + CSS.escape(uid + "-" + act));
    li?.scrollIntoView({ block: "nearest" });
  }, [act, open, long, uid]);

  const show = () => { setAct(selIdx); setOpen(true); requestAnimationFrame(() => list.current?.focus({ preventScroll: true })); };
  const hide = (refocus: boolean) => { setOpen(false); if (refocus) btn.current?.focus({ preventScroll: true }); };
  const choose = (i: number) => {
    const o = options[i];
    if (!o) return;
    if (o.value !== value) {
      onChange(o.value);
      const v = vRef.current;
      if (v && v.animate && !reduced()) v.animate([{ transform: "translateY(8px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.34,1.45,.64,1)" });
    }
    hide(true);
  };

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const last = options.length - 1;
    if (e.key === "ArrowDown") { e.preventDefault(); setAct((a) => Math.min(last, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAct((a) => Math.max(0, a - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setAct(0); }
    else if (e.key === "End") { e.preventDefault(); setAct(last); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(act); }
    else if (e.key === "Escape") { e.preventDefault(); hide(true); }
    else if (e.key === "Tab") hide(false);
    else if (e.key.length === 1) {
      typed.current += fold(e.key);
      clearTimeout(tt.current);
      tt.current = window.setTimeout(() => { typed.current = ""; }, 600);
      const hit = options.findIndex((o) => fold(o.label).indexOf(typed.current) === 0 || (!!o.badge && fold(o.badge).indexOf(typed.current) === 0));
      if (hit >= 0) setAct(hit);
    }
  };

  const name = ariaLabel || label || "";
  return (
    <div ref={root} className={"u031" + (open ? " is-open" : "") + (compact ? " is-compact" : "") + (className ? " " + className : "")}>
      {label && <span className="u031-lab" id={uid + "-lab"}>{label}</span>}
      <button
        ref={btn}
        className="u031-btn"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={uid}
        aria-labelledby={label ? uid + "-lab " + uid + "-v" : undefined}
        aria-label={label ? undefined : name + (cur ? ": " + cur.label : "")}
        onClick={() => (open ? hide(true) : show())}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); show(); } }}
      >
        {cur?.badge && <span className="u031-flag" style={{ ["--c" as string]: cur.color || "var(--ux-accent)" } as React.CSSProperties} aria-hidden="true">{cur.badge}</span>}
        <span className="u031-v" ref={vRef} id={uid + "-v"}><b>{cur?.label}</b>{cur?.sub && <small>{cur.sub}</small>}</span>
        <Car />
      </button>
      <ul
        ref={list}
        id={uid}
        className={"u031-list" + (open ? " is-open" : "") + (long ? " is-long" : "")}
        role="listbox"
        tabIndex={-1}
        aria-label={name}
        aria-activedescendant={open ? uid + "-" + act : undefined}
        onKeyDown={onListKey}
        onBlur={() => window.setTimeout(() => { if (root.current && !root.current.contains(document.activeElement)) setOpen(false); }, 0)}
      >
        <li className="u031-hl" role="presentation" aria-hidden="true" style={{ ["--i" as string]: act } as React.CSSProperties} />
        {options.map((o, i) => (
          <li key={o.value + "|" + i} id={uid + "-" + i} className="u031-o" role="option" aria-selected={i === selIdx}
            onPointerMove={() => { if (act !== i) setAct(i); }} onClick={() => choose(i)}>
            {o.badge && <span className="u031-flag" style={{ ["--c" as string]: o.color || "var(--ux-accent)" } as React.CSSProperties} aria-hidden="true">{o.badge}</span>}
            <span className="u031-t">{o.label}{o.sub && <small>{o.sub}</small>}</span>
            <Ck />
          </li>
        ))}
      </ul>
    </div>
  );
};

/** Chọn ngôn ngữ hiển thị: chỉ hai thứ tiếng trang đang có (vi, en) */
export const LangSelect: FC<{ className?: string; label?: boolean }> = ({ className, label = true }) => {
  const [, bump] = useState(0);
  useEffect(() => subscribeLang(() => bump((n) => n + 1)), []);
  const opts: SelectOption[] = [
    { value: "vi", badge: "VI", label: "Tiếng Việt", sub: tr("Việt Nam", "Vietnamese"), color: "linear-gradient(140deg,#E5484D,#FFB547)" },
    { value: "en", badge: "EN", label: "English", sub: tr("Tiếng Anh", "International"), color: "linear-gradient(140deg,#3D6BFF,#FF6B6B)" },
  ];
  return (
    <Select
      className={className}
      label={label ? tr("Ngôn ngữ hiển thị", "Display language") : undefined}
      ariaLabel={tr("Ngôn ngữ hiển thị", "Display language")}
      value={lang()}
      options={opts}
      onChange={(v) => setLang(v as Lang)}
    />
  );
};
