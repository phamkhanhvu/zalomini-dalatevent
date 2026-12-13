// Lucian UX/UI Prompt #336 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#336
import React, { FC, useEffect, useLayoutEffect, useRef, useState } from "react";
import { reduceMotion } from "../utils/motion";
import { tr } from "../i18n";
import "../css/ux/tokens.css";
import "../css/ux/u336.css";

export interface SheetItem {
  id: string;
  /** Số thứ tự giống thẻ trong trang */
  n: number;
  name: string;
  color: string;
  /** Dòng phụ: loại địa điểm, lịch gần nhất */
  sub: string;
  /** Khoảng cách đã định dạng, chỉ có khi người dùng chọn điểm xuất phát */
  dist?: string;
  /** Chữ dùng khi tìm (tên và các chương trình) */
  find: string;
}

interface Props {
  title: string;
  items: SheetItem[];
  currentId: string;
  /** Chọn một địa điểm; trả về false nếu bản đồ sẽ bị bảng ở nấc giữa che, khi đó bảng hạ xuống nấc thu gọn */
  onPick: (id: string, halfTop: number) => boolean | void;
}

const NAMES: [string, string][] = [["thu gọn", "collapsed"], ["một nửa", "half"], ["toàn màn hình", "full"]];
const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

/** Chỉ dùng bảng kéo trên màn hình hẹp (dưới 900px, cùng mốc với bố cục rộng của site) */
export function useNarrow(): boolean {
  const q = "(max-width: 899px)";
  const [on, setOn] = useState(() => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(q).matches);
  useEffect(() => {
    if (!window.matchMedia) return;
    const m = window.matchMedia(q);
    const f = () => setOn(m.matches);
    f();
    m.addEventListener ? m.addEventListener("change", f) : m.addListener(f);
    return () => (m.removeEventListener ? m.removeEventListener("change", f) : m.removeListener(f));
  }, []);
  return on;
}

/** Bảng kéo ba nấc (thu gọn, một nửa, toàn màn hình) nổi trên bản đồ, liệt kê các địa điểm đang lọc */
export const MapSheet: FC<Props> = ({ title, items, currentId, onPick }) => {
  const root = useRef<HTMLDivElement>(null);
  const sh = useRef<HTMLElement>(null);
  const ls = useRef<HTMLUListElement>(null);
  const [det, setDet] = useState(0);
  const [q, setQ] = useState("");
  const [bounce, setBounce] = useState("");
  // Trạng thái vật lý giữ trong ref, vẽ thẳng lên DOM như mẫu gốc
  const s = useRef({ H: 0, DET: [0, 0, 0], y: 0, vy: 0, target: 0, det: 0, raf: 0, last: 0, on: false, sy: 0, y0: 0, moved: false, hist: [] as [number, number][], dragEnd: 0 });

  const paint = () => {
    const o = s.current;
    if (!sh.current || !root.current) return;
    sh.current.style.transform = "translateY(" + o.y.toFixed(1) + "px)";
    const [, d1, d2] = o.DET;
    root.current.style.setProperty("--p", (d1 > d2 ? Math.max(0, Math.min(1, (d1 - o.y) / (d1 - d2))) : 0).toFixed(3));
  };
  const step = (now: number) => {
    const o = s.current;
    o.raf = 0;
    if (!root.current || !root.current.isConnected) return;
    const dt = Math.min(0.032, Math.max(0, (now - o.last) / 1000));
    o.last = now;
    o.vy += (-320 * (o.y - o.target) - 25 * o.vy) * dt;
    o.y += o.vy * dt;
    if (Math.abs(o.y - o.target) < 0.3 && Math.abs(o.vy) < 6) {
      o.y = o.target;
      o.vy = 0;
      paint();
      return;
    }
    paint();
    o.raf = requestAnimationFrame(step);
  };
  const run = () => {
    const o = s.current;
    if (reduceMotion()) {
      o.y = o.target;
      o.vy = 0;
      paint();
      return;
    }
    if (!o.raf) {
      o.last = performance.now();
      o.raf = requestAnimationFrame(step);
    }
  };
  const snap = (d: number) => {
    const o = s.current;
    o.det = Math.max(0, Math.min(2, d));
    o.target = o.DET[o.det];
    setDet(o.det);
    run();
  };

  // Nấc tính theo chiều cao vùng chứa: thu gọn chừa 116px (+ phần nút tròn nhô lên) (tiêu đề + ô tìm), một nửa, toàn màn hình cách mép trên 56px
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const o = s.current;
      const H = el.clientHeight;
      if (!H || H === o.H) return;
      o.H = H;
      // Bảng phủ tới đáy vùng trang; nấc thu gọn chừa thêm phần nút tròn của thanh dưới nhô lên (--tabbar-h) để tiêu đề và ô tìm không bị che
      const pad = parseFloat(getComputedStyle(el).getPropertyValue("--tabbar-h")) || 0;
      o.DET = [Math.max(56, H - 116 - pad), Math.round(H * 0.5), 56];
      if (sh.current) sh.current.style.height = H - 56 + "px";
      if (o.raf) cancelAnimationFrame(o.raf);
      o.raf = 0;
      o.target = o.DET[o.det];
      o.y = o.target;
      o.vy = 0;
      paint();
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
      if (s.current.raf) cancelAnimationFrame(s.current.raf);
      s.current.raf = 0;
    };
  }, []);

  // Ở nấc thu gọn danh sách gần như khuất: không cho Tab vào
  useEffect(() => {
    const el = ls.current;
    if (!el) return;
    if (det === 0) el.setAttribute("inert", "");
    else el.removeAttribute("inert");
  }, [det]);

  const band = (v: number) => {
    const D = s.current.DET;
    if (v < D[2]) return D[2] - (D[2] - v) * 0.25;
    if (v > D[0]) return D[0] + (v - D[0]) * 0.25;
    return v;
  };
  const down = (e: React.PointerEvent) => {
    const o = s.current;
    o.on = true;
    o.moved = false;
    o.sy = e.clientY;
    o.y0 = o.y;
    o.vy = 0;
    o.hist = [[performance.now(), o.y]];
    if (o.raf) {
      cancelAnimationFrame(o.raf);
      o.raf = 0;
    }
  };
  const move = (e: React.PointerEvent) => {
    const o = s.current;
    if (!o.on) return;
    if (e.pointerType === "mouse" && e.buttons === 0) return up();
    const raw = o.y0 + (e.clientY - o.sy);
    if (!o.moved && Math.abs(raw - o.y0) > 4) {
      o.moved = true;
      // Giữ con trỏ khi đã kéo thật (chạm nhẹ vào tay nắm vẫn là một lần bấm nút)
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        /* trình duyệt cũ */
      }
    }
    o.y = band(raw);
    paint();
    o.hist.push([performance.now(), o.y]);
    if (o.hist.length > 6) o.hist.shift();
  };
  const up = () => {
    const o = s.current;
    if (!o.on) return;
    o.on = false;
    if (!o.moved) {
      o.target = o.DET[o.det];
      run();
      return;
    }
    o.dragEnd = performance.now();
    const a = o.hist[0];
    const b = o.hist[o.hist.length - 1];
    const dt = (b[0] - a[0]) / 1000;
    o.vy = dt > 0.001 ? (b[1] - a[1]) / dt : 0;
    const proj = o.y + o.vy * 0.2;
    let best = 0;
    o.DET.forEach((d, i) => {
      if (Math.abs(d - proj) < Math.abs(o.DET[best] - proj)) best = i;
    });
    snap(best);
  };

  const pick = (id: string) => {
    const fits = onPick(id, s.current.DET[1]);
    setBounce("");
    requestAnimationFrame(() => setBounce(id));
    snap(fits === false ? 0 : 1);
  };

  const f = fold(q.trim());
  const shown = f ? items.filter((it) => fold(it.find).includes(f)) : items;
  const nm = NAMES[det];

  return (
    <div className="u336" ref={root}>
      <div className="u336-dim" />
      <section className="u336-sh" ref={sh} aria-label={title}>
        <div className="u336-hd" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          <button
            className="u336-gr"
            type="button"
            aria-label={tr("Đổi chiều cao bảng, đang ở nấc " + nm[0], "Change sheet height, now " + nm[1])}
            aria-keyshortcuts="ArrowUp ArrowDown"
            onClick={() => {
              if (performance.now() - s.current.dragEnd < 350) return;
              snap(s.current.det === 2 ? 0 : s.current.det + 1);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp") {
                e.preventDefault();
                snap(s.current.det + 1);
              }
              if (e.key === "ArrowDown") {
                e.preventDefault();
                snap(s.current.det - 1);
              }
            }}
          />
          <b>{title}</b>
          <span>{shown.length}{tr(" điểm", shown.length === 1 ? " place" : " places")}</span>
        </div>
        <label className="u336-sr">
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" /><path d="M11 11l3 3" /></svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => { if (s.current.det === 0) snap(1); }}
            placeholder={tr("Tìm theo tên hoặc chương trình", "Search by name or programme")}
            aria-label={tr("Tìm địa điểm", "Search places")}
            enterKeyHint="search"
          />
        </label>
        <ul className="u336-ls" ref={ls}>
          {shown.map((it) => (
            <li key={it.id}>
              <button type="button" className={"u336-it" + (bounce === it.id ? " on" : "")} aria-current={it.id === currentId ? "true" : undefined} onClick={() => pick(it.id)}>
                <i style={{ ["--c" as string]: it.color } as React.CSSProperties} aria-hidden="true">{it.n}</i>
                <span>
                  <b>{it.name}</b>
                  <small>{it.sub}</small>
                </span>
                {it.dist && <em>{it.dist}</em>}
              </button>
            </li>
          ))}
          {shown.length === 0 && <li className="u336-no">{tr("Không có địa điểm khớp.", "No matching places.")}</li>}
        </ul>
      </section>
    </div>
  );
};
