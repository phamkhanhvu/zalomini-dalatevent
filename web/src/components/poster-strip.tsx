import React, { FC, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Poster } from "../data/festival";
import { tr } from "../i18n";

const url = (src: string) => (import.meta.env.BASE_URL || "/") + src;

/** Dải poster nghệ sĩ cuộn ngang; bấm một poster để xem lớn */
export const PosterStrip: FC<{ posters: Poster[]; title?: string; onMore?: () => void; moreLabel?: string }> = ({ posters, title, onMore, moreLabel }) => {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % posters.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + posters.length) % posters.length));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, posters.length]);
  const cur = open === null ? null : posters[open];
  return (
    <div className="pst">
      {(title || onMore) && (
        <div className="pst-head">
          {title && <b className="pst-title">{title}</b>}
          {onMore && <button type="button" className="pst-more" onClick={onMore}>{moreLabel || tr("Xem chương trình", "See programme")}</button>}
        </div>
      )}
      <ul className="pst-track">
        {posters.map((p, i) => (
          <li key={p.src}>
            <button type="button" className="pst-item" onClick={() => setOpen(i)} aria-label={(p.role ? p.role + " " : "") + p.name}>
              <img src={url(p.src)} alt={(p.role ? p.role + " " : "") + p.name} loading="lazy" width={720} height={900} />
              <span className="pst-cap"><i>{p.role}</i><b>{p.name}</b></span>
            </button>
          </li>
        ))}
      </ul>
      {cur &&
        createPortal(
          <div className="pst-lb" role="dialog" aria-modal="true" aria-label={cur.name} onClick={() => setOpen(null)}>
            <img src={url(cur.src)} alt={(cur.role ? cur.role + " " : "") + cur.name} onClick={(e) => { e.stopPropagation(); setOpen(((open as number) + 1) % posters.length); }} />
            <button type="button" className="pst-x" onClick={() => setOpen(null)} aria-label={tr("Đóng", "Close")}>×</button>
            <span className="pst-n">{(open as number) + 1}/{posters.length}</span>
          </div>,
          document.body,
        )}
    </div>
  );
};
