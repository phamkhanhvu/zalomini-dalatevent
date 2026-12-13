// Lucian UX/UI Prompt #308 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#308
import React, { FC, useLayoutEffect, useRef, useState } from "react";
import { Program } from "../data/festival";
import { statusOf } from "../utils/time";
import { reduceMotion } from "../utils/motion";
import { catOf, ProgramCard } from "./program-card";
import { IconBookmark } from "./icons";
import { tr } from "../i18n";
import "../css/ux/tokens.css";
import "../css/ux/u308.css";

export type ProgView = "grid" | "list";
const KEY = "dlev.prog.view";

/** Kiểu xem đã chọn, nhớ trong máy */
export function useProgView(): [ProgView, (v: ProgView) => void] {
  const [v, setV] = useState<ProgView>(() => {
    try {
      return localStorage.getItem(KEY) === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  });
  const set = (n: ProgView) => {
    setV(n);
    try {
      localStorage.setItem(KEY, n);
    } catch {
      /* trình duyệt chặn lưu trữ */
    }
  };
  return [v, set];
}

/** Một hàng gọn trong kiểu Danh sách: ô ngày, tên, giờ và nơi diễn ra, nút lưu */
const ProgramRow: FC<{ program: Program; saved: boolean; onOpen: (p: Program) => void; onToggleSave: (p: Program) => void }> = ({ program, saved, onOpen, onToggleSave }) => {
  const cat = catOf(program.cat);
  const status = statusOf(program);
  const meta = [program.sub, program.venue].filter(Boolean).join(" · ");
  return (
    <li className={"u308-it" + (status === "ended" ? " is-ended" : "")}>
      <button type="button" className="u308-main" onClick={() => onOpen(program)}>
        <span className="u308-ph" style={{ background: cat.tint, color: cat.color }} aria-hidden="true"><b className={/^\d/.test(program.day) ? undefined : "is-word"}>{program.day}</b></span>
        <span className="u308-tx">
          <b>{program.title}</b>
          <span>
            {status === "live" && <i>{tr("Đang diễn ra · ", "Live now · ")}</i>}
            {status === "ended" && tr("Đã kết thúc · ", "Ended · ")}
            <span className="sr-only">{program.day} · </span>
            {meta}
          </span>
        </span>
      </button>
      <button
        type="button"
        className={"u308-sv" + (saved ? " on" : "")}
        aria-label={saved ? tr("Bỏ lưu chương trình", "Unsave programme") : tr("Lưu chương trình", "Save programme")}
        aria-pressed={saved}
        onClick={() => onToggleSave(program)}
      >
        <IconBookmark size={20} filled={saved} />
      </button>
    </li>
  );
};

interface Props {
  items: Program[];
  /** Tổng số chương trình theo bộ lọc (để ghi ở đầu danh sách) */
  total: number;
  view: ProgView;
  onView: (v: ProgView) => void;
  saved: { has: (id: string) => boolean };
  onOpen: (p: Program) => void;
  onToggleSave: (p: Program) => void;
}

type Box = { x: number; y: number; w: number; h: number };
const PH = { grid: ".pc-date", list: ".u308-ph" } as const;

/** Danh sách chương trình đổi qua lại giữa Lưới (thẻ) và Danh sách (hàng); ô ngày trượt và co giãn sang chỗ mới */
export const ProgramViews = React.forwardRef<HTMLDivElement, Props>(({ items, total, view, onView, saved, onOpen, onToggleSave }, ref) => {
  const box = useRef<HTMLDivElement | null>(null);
  const before = useRef<Box[] | null>(null);
  const setRef = (el: HTMLDivElement | null) => {
    box.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };
  const photos = (v: ProgView) => (box.current ? Array.from(box.current.querySelectorAll<HTMLElement>(PH[v])) : []);
  const rect = (el: HTMLElement): Box => {
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  };

  const pick = (v: ProgView) => {
    if (v === view) return;
    before.current = reduceMotion() ? null : photos(view).map(rect);
    onView(v);
  };

  // Sau khi đổi kiểu xem: từng ô ngày đi từ chỗ cũ, cỡ cũ về chỗ mới (thời lượng, đường cong, độ trễ như mẫu gốc)
  useLayoutEffect(() => {
    const a = before.current;
    before.current = null;
    if (!a || !a.length) return;
    const list = view === "list";
    photos(view).forEach((ph, i) => {
      const o = a[i];
      if (!o || typeof ph.animate !== "function") return;
      const b = rect(ph);
      if (!b.w || !b.h) return;
      const sx = o.w / b.w;
      const sy = o.h / b.h;
      ph.animate(
        [{ transform: "translate(" + (o.x - b.x) + "px," + (o.y - b.y) + "px) scale(" + sx + "," + sy + ")", borderRadius: (list ? 14 / sx : 10 / sx) + "px" }, { transform: "none" }],
        { duration: 560, delay: i * 25, easing: "cubic-bezier(.3,1.15,.4,1)", fill: "backwards" }
      );
      // Chữ trong ô ngày hiện lại khi ô đã vào chỗ, để không bị kéo méo lúc co giãn
      Array.from(ph.children).forEach((c) => (c as HTMLElement).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, delay: 300 + i * 30, fill: "backwards" }));
      if (list) {
        const tx = ph.parentElement?.querySelector<HTMLElement>(".u308-tx");
        tx?.animate([{ opacity: 0, transform: "translateX(-10px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: 300 + i * 30, fill: "backwards" });
      }
    });
  }, [view]);

  return (
    <div className="u308 pad" ref={setRef}>
      <div className="u308-hd">
        <b>{total}{tr(" chương trình", total === 1 ? " programme" : " programmes")}</b>
        <div className="u308-vs" role="group" aria-label={tr("Kiểu xem", "View")}>
          <button className="u308-v" type="button" aria-pressed={view === "grid"} aria-label={tr("Xem dạng lưới", "Grid view")} onClick={() => pick("grid")}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="5" height="5" rx="1" /><rect x="9" y="2" width="5" height="5" rx="1" /><rect x="2" y="9" width="5" height="5" rx="1" /><rect x="9" y="9" width="5" height="5" rx="1" /></svg>
          </button>
          <button className="u308-v" type="button" aria-pressed={view === "list"} aria-label={tr("Xem dạng danh sách", "List view")} onClick={() => pick("list")}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h12" /></svg>
          </button>
        </div>
      </div>
      {view === "grid" ? (
        <div className="list">
          {items.map((p) => (
            <ProgramCard key={p.id} program={p} saved={saved.has(p.id)} onOpen={onOpen} onToggleSave={onToggleSave} />
          ))}
        </div>
      ) : (
        <ul className="u308-g">
          {items.map((p) => (
            <ProgramRow key={p.id} program={p} saved={saved.has(p.id)} onOpen={onOpen} onToggleSave={onToggleSave} />
          ))}
        </ul>
      )}
    </div>
  );
});
ProgramViews.displayName = "ProgramViews";
