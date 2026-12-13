// Lucian UX/UI element #041 — MIT License, (c) 2026 Seokwoooo
import React, { FC, KeyboardEvent, ReactNode, startTransition, useEffect, useLayoutEffect, useRef, useState } from "react";
import "../css/ux/tokens.css";
import "../css/ux/u041.css";
import { reduceMotion } from "../utils/motion";

export interface TabBarItem {
  key: string;
  label: string;
  icon: ReactNode;
  /** Số hiện trên biểu tượng (0 thì không hiện) và câu đọc cho trình đọc màn hình */
  badge?: number;
  badgeLabel?: string;
}

/**
 * Thanh điều hướng dưới có khía: nút tròn nổi lên trên mục đang chọn, mép trên của thanh lõm theo
 * và trượt theo kiểu lò xo; biểu tượng nhấc lên trong vòng tròn, tên mục hiện bên dưới.
 * Phím mũi tên trái/phải chuyển mục. Không mục nào khớp trang đang xem thì không có khía.
 */
export const TabBar: FC<{ items: TabBarItem[]; active: string | null; onChange: (key: string) => void; label: string }> = ({ items, active, onChange, label }) => {
  const root = useRef<HTMLElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const sim = useRef({ x: 0, v: 0, target: 0, raf: 0, ready: false, prev: -1 });
  const idx = items.findIndex((t) => t.key === active);
  // Như mẫu gốc: bấm là chọn ngay (khía trượt, biểu tượng nhấc lên), không chờ trang mới tải xong.
  // Khi đường dẫn đổi (bấm, nút Quay lại, liên kết khác) thì theo đường dẫn.
  const [sel, setSel] = useState(idx);
  const selRef = useRef(sel);
  selRef.current = sel;
  useLayoutEffect(() => setSel(idx), [idx]);

  const setX = (x: number) => root.current?.style.setProperty("--x", x.toFixed(2) + "px");
  const center = (i: number) => {
    const b = btns.current[i];
    const li = b?.parentElement;
    return li && b ? li.offsetLeft + b.offsetWidth / 2 : 0;
  };
  const step = () => {
    const s = sim.current;
    const a = (s.target - s.x) * 0.16 - s.v * 0.42;
    s.v += a;
    s.x += s.v;
    setX(s.x);
    if (Math.abs(s.target - s.x) > 0.3 || Math.abs(s.v) > 0.3) s.raf = requestAnimationFrame(step);
    else {
      s.x = s.target;
      s.v = 0;
      setX(s.x);
      s.raf = 0;
    }
  };
  const jump = () => {
    const s = sim.current;
    const i = selRef.current;
    if (i < 0) return;
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    s.v = 0;
    s.x = s.target = center(i);
    setX(s.x);
  };

  // Lần đầu (và khi trước đó không có mục nào được chọn): đặt thẳng vào chỗ, không trượt
  useLayoutEffect(() => {
    const s = sim.current;
    const was = s.prev;
    s.prev = sel;
    if (sel < 0) return;
    if (!s.ready || was < 0 || reduceMotion()) {
      s.ready = true;
      jump();
      return;
    }
    s.target = center(sel);
    if (!s.raf) s.raf = requestAnimationFrame(step);
  }, [sel]);

  // Đổi khổ màn hình: đặt khía thẳng vào chỗ. Chỉ dừng khung hình khi thanh bị gỡ khỏi trang.
  useEffect(() => {
    const onResize = () => jump();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(sim.current.raf);
      sim.current.raf = 0;
    };
  }, []);

  // Đổi ngôn ngữ làm đổi tên mục nhưng không đổi bề rộng ô; vẫn đặt lại cho chắc khi danh sách đổi
  useLayoutEffect(() => {
    if (sim.current.ready && !sim.current.raf) jump();
  }, [items.length]);

  const select = (i: number, focus = false) => {
    if (focus) btns.current[i]?.focus();
    setSel(i);
    // Trang mới dựng sau, nhường khung hình cho hiệu ứng lò xo
    if (i !== idx) startTransition(() => onChange(items[i].key));
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    select((i + d + items.length) % items.length, true);
  };
  const focusIdx = sel >= 0 ? sel : 0;

  return (
    <nav ref={root} className={"u041" + (sel < 0 ? " is-none" : "")} aria-label={label}>
      <div className="u041-in">
        <span className="u041-shadow" aria-hidden="true" />
        <div className="u041-bar" aria-hidden="true" />
        <span className="u041-bub" aria-hidden="true" />
        <ul className="u041-tabs">
          {items.map((t, i) => (
            <li key={t.key}>
              <button
                ref={(el) => (btns.current[i] = el)}
                className="u041-tab"
                type="button"
                aria-current={i === sel ? "page" : undefined}
                tabIndex={i === focusIdx ? 0 : -1}
                onClick={() => select(i)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <span className="u041-ic" aria-hidden="true">{t.icon}</span>
                {!!t.badge && <em className="u041-bd" aria-hidden="true">{t.badge > 99 ? "99+" : t.badge}</em>}
                <span className="u041-lab">{t.label}</span>
                {!!t.badge && t.badgeLabel && <span className="u041-sr">, {t.badgeLabel}</span>}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
};
