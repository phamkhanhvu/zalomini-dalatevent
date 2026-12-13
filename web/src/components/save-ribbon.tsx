// Lucian UX/UI element #012 — MIT License, (c) 2026 Seokwoooo
import React, { FC, useEffect, useLayoutEffect, useRef, useState } from "react";
import { reduceMotion } from "../utils/motion";
import { tr } from "../i18n";
import "../css/ux/tokens.css";
import "../css/ux/u012.css";

let seq = 0;
const PARTS: [string, string][] = [
  ["0deg", "#FFC14D"],
  ["45deg", "#FF6B6B"],
  ["90deg", "#8B6CFF"],
  ["135deg", "#22C3A6"],
  ["180deg", "#FFC14D"],
  ["225deg", "#FF6B6B"],
  ["270deg", "#3D8BFF"],
  ["315deg", "#FF9F5A"],
];

/**
 * Nút "Lưu sự kiện" dạng dải ruy băng ở bảng chi tiết chương trình.
 * Trạng thái lấy từ danh sách đã lưu sẵn có (utils/saved, lưu trên máy người dùng); không có số đếm vì site không lưu tổng lượt lưu.
 */
export const SaveRibbon: FC<{ saved: boolean; title: string; onToggle: () => void }> = ({ saved, title, onToggle }) => {
  const [gid] = useState(() => "u012-g-" + ++seq);
  const [burst, setBurst] = useState(false);
  const roll = useRef<HTMLSpanElement>(null);
  const t = useRef(0);
  const first = useRef(true);

  // Bề ngang ô chữ lăn theo chữ đang hiện (như mẫu gốc)
  useLayoutEffect(() => {
    let tries = 0, r = 0;
    const fit = () => {
      const el = roll.current;
      const kid = el?.children[saved ? 1 : 0] as HTMLElement | undefined;
      if (!el || !kid) return;
      // Bảng chi tiết có thể chưa hiện xong nên chưa đo được: thử lại ở vài khung hình sau
      if (kid.offsetWidth) el.style.width = kid.offsetWidth + "px";
      else if (tries++ < 10) r = requestAnimationFrame(fit);
    };
    fit();
    return () => cancelAnimationFrame(r);
  });

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.clearTimeout(t.current);
    setBurst(false);
    if (saved && !reduceMotion()) {
      // Khởi động lại hiệu ứng ở khung hình kế tiếp
      const r = requestAnimationFrame(() => {
        setBurst(true);
        t.current = window.setTimeout(() => setBurst(false), 900);
      });
      return () => cancelAnimationFrame(r);
    }
  }, [saved]);
  useEffect(() => () => window.clearTimeout(t.current), []);

  const label = saved ? tr("Bỏ lưu sự kiện ", "Remove from saved: ") + title : tr("Lưu sự kiện ", "Save event: ") + title;
  return (
    <div className={"u012" + (saved ? " is-on" : "") + (burst ? " is-burst" : "")}>
      <button className="u012-btn" type="button" aria-pressed={saved} aria-label={label} onClick={onToggle}>
        <span className="u012-ring" aria-hidden="true" />
        <span className="u012-icon" aria-hidden="true">
          <svg viewBox="0 0 44 56">
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#FFC14D" />
                <stop offset="1" stopColor="#FF6B6B" />
              </linearGradient>
            </defs>
            <path className="u012-in" style={{ fill: "url(#" + gid + ")" }} d="M6 4h32a2 2 0 0 1 2 2v46l-18-12L4 52V6a2 2 0 0 1 2-2z" />
            <path className="u012-out" d="M6 4h32a2 2 0 0 1 2 2v46l-18-12L4 52V6a2 2 0 0 1 2-2z" />
          </svg>
        </span>
        {PARTS.map(([a, c]) => (
          <span key={a} className="u012-p" style={{ "--a": a, "--c": c } as React.CSSProperties} aria-hidden="true" />
        ))}
      </button>
      <p className="u012-meta" aria-live="polite">
        <span className="u012-roll u012-lab" ref={roll}>
          <span aria-hidden={saved}>{tr("Lưu sự kiện", "Save event")}</span>
          <span aria-hidden={!saved}>{tr("Đã lưu vào Lịch trình", "Saved to My plan")}</span>
        </span>
      </p>
    </div>
  );
};
