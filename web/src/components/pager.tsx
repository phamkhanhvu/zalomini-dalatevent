// Lucian UX/UI Prompt #449 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#449
import React, { FC, useEffect, useRef } from "react";
import { tr } from "../i18n";
import "../css/ux/tokens.css";
import "../css/ux/u449.css";

/** Các ô số: luôn 7 ô khi có từ 7 trang trở lên ("" là dấu …), ít trang hơn thì mỗi trang một ô */
export function pageWindow(cur: number, total: number): (number | "")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (cur <= 4) return [1, 2, 3, 4, 5, "", total];
  if (cur >= total - 3) return [1, "", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "", cur - 1, cur, cur + 1, "", total];
}

/** Thanh số trang: viên nền nhảy sang số mới, số và dấu … cuộn lên/xuống khi cửa sổ trang dịch chuyển */
export const Pager: FC<{ page: number; total: number; onPage: (n: number) => void }> = ({ page, total, onPage }) => {
  const sl = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const prev = useRef(page);
  const win = pageWindow(page, total);

  // Hiệu ứng cuộn số làm trực tiếp trên DOM như mẫu gốc (React không vẽ chữ trong ô), chỉ ở những ô đổi giá trị
  useEffect(() => {
    const back = page < prev.current;
    const moved = page !== prev.current;
    prev.current = page;
    const slots = sl.current ? Array.from(sl.current.querySelectorAll<HTMLButtonElement>(".u449-n")) : [];
    win.forEach((v, k) => {
      const b = slots[k];
      if (!b) return;
      const old = b.getAttribute("data-v");
      if (old === String(v)) return;
      b.setAttribute("data-v", String(v));
      const txt = v === "" ? "…" : String(v);
      const o = b.querySelector("span:not(.is-out)");
      if (old === null || !o) {
        b.textContent = "";
        const first = document.createElement("span");
        first.textContent = txt;
        b.appendChild(first);
        return;
      }
      b.querySelectorAll(".is-out").forEach((s) => s.remove());
      const s = document.createElement("span");
      s.textContent = txt; s.className = "is-in";
      b.classList.toggle("is-back", back);
      o.className = "is-out"; b.appendChild(s);
      window.setTimeout(() => { if (o.isConnected) o.remove(); }, 320);
    });
    const p = pill.current;
    if (p && moved) { p.classList.remove("is-sq"); void p.offsetWidth; p.classList.add("is-sq"); }
  }, [page, total]);

  if (total < 2) return null;
  const at = win.indexOf(page);
  const go = (n: number) => { n = Math.max(1, Math.min(total, n)); if (n !== page) onPage(n); };
  const label = (n: number) => tr("Trang ", "Page ") + n;
  return (
    <div className="u449">
      <nav className="u449-nav" aria-label={tr("Chuyển trang", "Pages")}>
        <button type="button" className="u449-ar u449-pv" aria-label={tr("Trang trước", "Previous page")} disabled={page === 1} onClick={() => go(page - 1)}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>
        </button>
        <div className="u449-sl" ref={sl} style={{ gridTemplateColumns: `repeat(${win.length},32px)` }}>
          <span ref={pill} className="u449-pill" aria-hidden="true" style={{ ["--x" as string]: at * 34 + "px" }} />
          {win.map((v, k) => (
            <button
              key={k}
              type="button"
              className={"u449-n" + (v === "" ? " is-dots" : "")}
              aria-hidden={v === "" ? true : undefined}
              tabIndex={v === "" ? -1 : 0}
              aria-label={v === "" ? undefined : label(v)}
              aria-current={v === page ? "page" : undefined}
              onClick={() => v !== "" && go(v)}
            />
          ))}
        </div>
        <button type="button" className="u449-ar u449-nx" aria-label={tr("Trang sau", "Next page")} disabled={page === total} onClick={() => go(page + 1)}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
        </button>
      </nav>
      <p className="u449-live" role="status">{label(page)}</p>
    </div>
  );
};
