import React, { FC, useEffect, useRef } from "react";
import { loadConfetti, reduceMotion } from "../utils/motion";

/* Cánh hoa (vẽ bằng SVG): hồng mai anh đào, vàng dã quỳ, cam và trắng */
const petal = (fill: string, edge: string) =>
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="48" viewBox="0 0 40 48"><path d="M20 46C8 38 2 26 5 14 7 6 14 2 20 8c6-6 13-2 15 6 3 12-3 24-15 32z" fill="${fill}" stroke="${edge}" stroke-width="1.5"/><path d="M20 10v30" stroke="${edge}" stroke-width="1" opacity=".5"/></svg>`);
const PETALS = [petal("#ffc1d9", "#f08ab4"), petal("#ffd76a", "#e8a514"), petal("#ffe0ec", "#f3a3c4"), petal("#ffb38a", "#f15a25")].map((src) => ({ src, width: 40, height: 48, replaceColor: false }));

/**
 * Cánh hoa rơi nhẹ trên dải banner đầu trang chủ (tsParticles).
 * Chỉ chạy khi banner đang nằm trong màn hình và trang đang mở; máy bật "giảm chuyển động" thì không hiện.
 */
export const Petals: FC = () => {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = cv.current;
    if (!canvas || reduceMotion()) return;
    let live = true, timer = 0, visible = true;
    let fire: ((o: Record<string, unknown>) => Promise<unknown>) | null = null;
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); }) : null;
    io?.observe(canvas);
    const drop = () => {
      if (!live) return;
      if (fire && visible && !document.hidden) {
        fire({
          particleCount: 1, startVelocity: 0, ticks: 900, gravity: 0.12 + Math.random() * 0.1, drift: (Math.random() - 0.5) * 1.1,
          origin: { x: Math.random(), y: -0.08 }, scalar: 1.7 + Math.random() * 1.1, shapes: ["image"], shapeOptions: { image: PETALS },
          flat: false, disableForReducedMotion: true,
        }).catch(() => undefined);
      }
      timer = window.setTimeout(drop, window.innerWidth > 900 ? 420 : 620);
    };
    // Tải sau khi trang đã hiện xong để không làm chậm lúc mở
    const start = window.setTimeout(() => {
      loadConfetti()
        .then((c) => (c as unknown as { create: (el: HTMLCanvasElement, o: object) => Promise<typeof fire> }).create(canvas, { resize: true }))
        .then((f) => { if (live) { fire = f; drop(); } })
        .catch(() => undefined);
    }, 1200);
    return () => {
      live = false;
      window.clearTimeout(start);
      window.clearTimeout(timer);
      io?.disconnect();
    };
  }, []);
  return <canvas ref={cv} id="bn-petals" className="bn-petals" aria-hidden="true" />;
};
