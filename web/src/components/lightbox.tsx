// Lucian UX/UI element #061 — MIT License, (c) 2026 Seokwoooo
import React, { FC, MutableRefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { reduceMotion } from "../utils/motion";
import { tr } from "../i18n";
import "../css/ux/tokens.css";
import "../css/ux/u061.css";

export interface LightboxPhoto {
  src: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  /** Chú thích chính (chữ đậm) */
  title: string;
  /** Dòng nhỏ phía trên chú thích, ví dụ nguồn ảnh */
  sub?: string;
}

type Rect = { l: number; t: number; w: number; h: number; r: string };
const EASE = "cubic-bezier(.2,.8,.2,1)";

interface Opts {
  /** Gọi khi đổi ảnh trong lúc xem, để nơi chứa ảnh nhỏ (ví dụ băng chuyền) cuộn tới đúng ảnh */
  onIndex?: (i: number) => void;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Xem ảnh lớn: bấm ảnh nhỏ, ảnh phóng ra từ đúng chỗ của nó; đóng thì thu về chỗ cũ.
 * Nhấp đúp hoặc lăn chuột để phóng to và kéo xem; vuốt ngang để đổi ảnh, kéo xuống để đóng.
 * Bàn phím: Enter mở, mũi tên đổi ảnh, Esc đóng, đóng xong con trỏ quay về ảnh nhỏ.
 *
 * Dùng: const lb = useLightbox(photos); <button {...lb.thumb(i)}><img …/></button> … {lb.lightbox}
 */
export function useLightbox(photos: LightboxPhoto[], opts: Opts = {}) {
  const thumbs = useRef<(HTMLElement | null)[]>([]);
  const [start, setStart] = useState<number | null>(null);
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const open = useCallback((i: number) => {
    setStart((s) => (s === null ? i : s));
    optsRef.current.onOpenChange?.(true);
  }, []);
  const thumb = (i: number) => ({
    ref: (el: HTMLElement | null) => {
      thumbs.current[i] = el;
    },
    type: "button" as const,
    onClick: () => open(i),
    "aria-haspopup": "dialog" as const,
    "aria-label": tr("Xem ảnh lớn: ", "View larger: ") + (photos[i]?.title || photos[i]?.alt || ""),
  });
  const lightbox =
    start !== null && photos.length && typeof document !== "undefined"
      ? createPortal(
          <Viewer
            photos={photos}
            start={Math.min(start, photos.length - 1)}
            thumbs={thumbs}
            onIndex={(i) => optsRef.current.onIndex?.(i)}
            onDone={() => {
              setStart(null);
              optsRef.current.onOpenChange?.(false);
            }}
          />,
          document.body,
        )
      : null;
  return { thumb, open, lightbox };
}

const Viewer: FC<{ photos: LightboxPhoto[]; start: number; thumbs: MutableRefObject<(HTMLElement | null)[]>; onIndex: (i: number) => void; onDone: () => void }> = ({ photos, start, thumbs, onIndex, onDone }) => {
  const n = photos.length;
  const [cur, setCur] = useState(start);
  const [shown, setShown] = useState(false);
  const [ready, setReady] = useState(false);
  const [zoom, setZoomLabel] = useState(1);
  const [contain, setContain] = useState(false);
  const view = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const xBtn = useRef<HTMLButtonElement>(null);
  const st = useRef({ z: 1, tx: 0, ty: 0, cur: start, busy: true, closing: false });
  const rm = reduceMotion();

  /* ---------- đo đạc ---------- */
  const thumbRect = (i: number): Rect | null => {
    const t = thumbs.current[i];
    if (!t) return null;
    const r = t.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { l: r.left, t: r.top, w: r.width, h: r.height, r: getComputedStyle(t).borderRadius || "0px" };
  };
  const dims = (i: number): [number, number] | null => {
    const el = img.current;
    if (el && el.naturalWidth && i === st.current.cur && el.complete) return [el.naturalWidth, el.naturalHeight];
    const ti = thumbs.current[i]?.querySelector("img");
    if (ti && ti.naturalWidth) return [ti.naturalWidth, ti.naturalHeight];
    return null;
  };
  /** Khung ảnh vừa khít màn hình, giữ đúng tỉ lệ ảnh */
  const fitRect = (i: number): Rect => {
    const W = window.innerWidth, H = window.innerHeight;
    const d = dims(i);
    if (!d) return { l: 0, t: 0, w: W, h: H, r: "0px" };
    const s = Math.min(W / d[0], H / d[1]);
    const w = d[0] * s, h = d[1] * s;
    return { l: (W - w) / 2, t: (H - h) / 2, w, h, r: "0px" };
  };
  const place = (r: Rect) => {
    const f = frame.current;
    if (!f) return;
    f.style.left = r.l + "px";
    f.style.top = r.t + "px";
    f.style.width = r.w + "px";
    f.style.height = r.h + "px";
  };
  const refit = () => {
    const i = st.current.cur;
    setContain(!dims(i));
    place(fitRect(i));
  };
  const morph = (a: Rect | null, b: Rect | null, done: () => void, hold = false) => {
    const f = frame.current;
    if (rm || !f || typeof f.animate !== "function" || (!a && !b)) return done();
    const full = fitRect(st.current.cur);
    const A = a || full, B = b || full;
    const anim = f.animate(
      [
        { left: A.l + "px", top: A.t + "px", width: A.w + "px", height: A.h + "px", borderRadius: A.r, opacity: 1 },
        { left: B.l + "px", top: B.t + "px", width: B.w + "px", height: B.h + "px", borderRadius: B.r, opacity: b ? 1 : 0 },
      ],
      { duration: 520, easing: EASE, fill: hold ? "forwards" : "none" },
    );
    anim.onfinish = done;
    anim.oncancel = done;
  };
  const hideThumb = (i: number, hide: boolean) => {
    const t = thumbs.current[i];
    if (t) t.style.visibility = hide ? "hidden" : "";
  };

  /* ---------- phóng to ---------- */
  const apply = () => {
    const l = layer.current, s = st.current;
    if (l) l.style.transform = "translate(" + s.tx + "px," + s.ty + "px) scale(" + s.z + ")";
  };
  const setZoom = (nz: number, ox = 0, oy = 0) => {
    const v = view.current, s = st.current;
    if (!v) return;
    const W = v.clientWidth, H = v.clientHeight;
    if (nz > 1) {
      s.tx = Math.min(0, Math.max(W - W * nz, ox - ((ox - s.tx) * nz) / s.z));
      s.ty = Math.min(0, Math.max(H - H * nz, oy - ((oy - s.ty) * nz) / s.z));
    } else {
      s.tx = 0;
      s.ty = 0;
    }
    s.z = nz;
    apply();
    setZoomLabel(nz);
  };

  /* ---------- mở ---------- */
  useLayoutEffect(() => {
    const i = start;
    st.current.cur = i;
    refit();
    hideThumb(i, true);
    const from = thumbRect(i);
    xBtn.current?.focus({ preventScroll: true });
    const r = requestAnimationFrame(() => setShown(true));
    morph(from, null, () => {
      st.current.busy = false;
      setReady(true);
      xBtn.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(r);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onResize = () => {
      setZoom(1);
      refit();
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      hideThumb(st.current.cur, false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- đóng ---------- */
  const close = () => {
    const s = st.current;
    if (s.closing) return;
    s.closing = true;
    const i = s.cur;
    setReady(false);
    layer.current?.classList.remove("now");
    setZoom(1);
    if (view.current) view.current.style.transform = "";
    root.current?.style.removeProperty("--so");
    setShown(false);
    morph(null, thumbRect(i), () => {
      hideThumb(i, false);
      thumbs.current[i]?.focus({ preventScroll: true });
      onDone();
    }, true);
  };

  /* ---------- đổi ảnh ---------- */
  const go = (d: number) => {
    const s = st.current;
    if (s.closing || n < 2) return;
    const next = (s.cur + d + n) % n;
    hideThumb(s.cur, false);
    s.cur = next;
    onIndex(next);
    hideThumb(next, true);
    setZoom(1);
    setCur(next);
    const l = layer.current;
    if (!rm && l && typeof l.animate === "function") l.animate([{ transform: "translateX(" + d * 40 + "px)", opacity: 0.2 }, { transform: "none", opacity: 1 }], { duration: 420, easing: EASE });
  };
  const mounted = useRef(false);
  useLayoutEffect(() => {
    if (mounted.current) refit();
    mounted.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur]);

  /* ---------- chuột, chạm ---------- */
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (st.current.closing) return;
      const r = v.getBoundingClientRect(), k = v.clientWidth / r.width;
      layer.current?.classList.add("now");
      setZoom(Math.max(1, Math.min(3, st.current.z * (e.deltaY < 0 ? 1.12 : 0.89))), (e.clientX - r.left) * k, (e.clientY - r.top) * k);
    };
    v.addEventListener("wheel", onWheel, { passive: false });
    return () => v.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const drag = useRef({ sx: 0, sy: 0, ox: 0, oy: 0, mode: "" as "" | "wait" | "pan" | "down" | "side", outside: false });
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest("button") || st.current.closing) return;
    const g = drag.current, s = st.current;
    g.sx = e.clientX;
    g.sy = e.clientY;
    g.ox = s.tx;
    g.oy = s.ty;
    g.mode = "wait";
    g.outside = !frame.current?.contains(e.target as Node);
    view.current?.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const g = drag.current, s = st.current, v = view.current, l = layer.current;
    if (!g.mode || !v || !l) return;
    const r = v.getBoundingClientRect(), k = v.clientWidth / r.width;
    const dx = (e.clientX - g.sx) * k, dy = (e.clientY - g.sy) * k;
    if (g.mode === "wait" && Math.hypot(dx, dy) > 6) g.mode = s.z > 1 ? "pan" : Math.abs(dy) > Math.abs(dx) ? "down" : "side";
    if (g.mode === "pan") {
      l.classList.add("now");
      const W = v.clientWidth, H = v.clientHeight;
      s.tx = Math.min(0, Math.max(W - W * s.z, g.ox + dx));
      s.ty = Math.min(0, Math.max(H - H * s.z, g.oy + dy));
      apply();
    } else if (g.mode === "down") {
      const d = Math.max(0, dy);
      v.style.transform = "translateY(" + d + "px) scale(" + (1 - d / 1600) + ")";
      root.current?.style.setProperty("--so", Math.max(0.2, 1 - d / 300).toFixed(2));
    } else if (g.mode === "side") {
      l.classList.add("now");
      l.style.transform = "translateX(" + dx * 0.5 + "px)";
    }
  };
  const onUp = (e: React.PointerEvent) => {
    const g = drag.current, v = view.current, l = layer.current;
    if (!g.mode || !v || !l) return;
    const r = v.getBoundingClientRect(), k = v.clientWidth / r.width;
    const dx = (e.clientX - g.sx) * k, dy = (e.clientY - g.sy) * k, m = g.mode;
    g.mode = "";
    l.classList.remove("now");
    if (m === "wait" && g.outside && e.type === "pointerup" && st.current.z === 1) {
      // Chạm vào nền ngoài ảnh: đóng
      close();
    } else if (m === "down") {
      if (dy > 110) return close();
      v.style.transition = "transform .4s cubic-bezier(.34,1.4,.64,1)";
      v.style.transform = "";
      root.current?.style.removeProperty("--so");
      window.setTimeout(() => {
        if (view.current) view.current.style.transition = "";
      }, 420);
    } else if (m === "side") {
      l.style.transform = "";
      if (Math.abs(dx) > 70) go(dx < 0 ? 1 : -1);
    }
  };
  const onDbl = (e: React.MouseEvent) => {
    const v = view.current;
    if (!v || (e.target as Element).closest("button")) return;
    const r = v.getBoundingClientRect(), k = v.clientWidth / r.width;
    layer.current?.classList.remove("now");
    setZoom(st.current.z > 1 ? 1 : 2, (e.clientX - r.left) * k, (e.clientY - r.top) * k);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "Tab") {
      e.preventDefault();
      xBtn.current?.focus();
    }
  };

  const p = photos[cur];
  return (
    <div className={"u061 u061-lb" + (shown ? " is-open" : "") + (ready ? " is-ready" : "") + (zoom > 1 ? " is-zoom" : "")} ref={root} onKeyDown={onKey}>
      <div className="u061-scrim" aria-hidden="true" />
      <div
        className="u061-view"
        ref={view}
        role="dialog"
        aria-modal="true"
        aria-label={tr("Xem ảnh", "Photo viewer")}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onDoubleClick={onDbl}
      >
        <div className="u061-img" ref={layer}>
          <div className={"u061-frame" + (contain ? " is-contain" : "")} ref={frame}>
            <img ref={img} src={p.src} srcSet={p.srcSet} sizes={p.srcSet ? "100vw" : undefined} alt={p.alt} draggable={false} onLoad={refit} />
          </div>
        </div>
        <div className="u061-ui">
          <span className="u061-zoom" aria-hidden={zoom <= 1}>{Math.round(zoom * 10) / 10}× {tr("phóng to", "zoom")}</span>
          <button className="u061-x" type="button" ref={xBtn} aria-label={tr("Đóng", "Close")} onClick={close}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          <div className="u061-cap" aria-live="polite">
            <span>
              {p.sub && <small>{p.sub}</small>}
              <b>{p.title}</b>
            </span>
            {n > 1 && <em>{cur + 1} / {n}</em>}
          </div>
        </div>
      </div>
    </div>
  );
};
