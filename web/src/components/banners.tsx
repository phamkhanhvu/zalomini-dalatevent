import React, { FC, useEffect, useRef, useState } from "react";
import sanMayL from "../static/img/bn-that-san-may-l.webp";
import sanMayS from "../static/img/bn-that-san-may-s.webp";
import quangTruong from "../static/img/bn-that-quang-truong-l.webp";
import tltyBang from "../static/img/bn-that-tlty-bang-l.webp";
import hoXuanHuong from "../static/img/bn-that-ho-xuan-huong-l.webp";
import tltyThuyen from "../static/img/bn-that-tlty-thuyen-l.webp";
import { tr } from "../i18n";
import { Petals } from "./petals";
import { LightboxPhoto, useLightbox } from "./lightbox";

/**
 * Banner đầu trang chủ: ảnh chụp thật Đà Lạt do chủ dự án gửi ngày 11.12.2026 (thay bộ banner ảnh AI cũ).
 * Đã cắt 16:9 và bỏ logo, chữ đóng dấu của bên khác ở góc ảnh. Chữ chú thích vẽ bằng HTML nên đổi được ngôn ngữ.
 * w: chiều rộng ảnh lớn; s: bản nhỏ cho điện thoại (nếu có).
 */
const BANNERS: { l: string; w: number; s?: string; vi: string; en: string; altVi: string; altEn: string }[] = [
  { l: sanMayL, w: 1200, s: sanMayS, vi: "Săn mây, đón bình minh", en: "Chase the clouds at sunrise", altVi: "Biển mây và bình minh trên đồi Đà Lạt", altEn: "Sea of clouds at sunrise over the Da Lat hills" },
  { l: quangTruong, w: 566, vi: "Quảng trường Lâm Viên bên hồ Xuân Hương", en: "Lam Vien Square by Xuan Huong Lake", altVi: "Quảng trường Lâm Viên và hồ Xuân Hương nhìn từ trên cao", altEn: "Aerial view of Lam Vien Square and Xuan Huong Lake" },
  { l: tltyBang, w: 678, vi: "Thung Lũng Tình Yêu", en: "Valley of Love", altVi: "Hồ và bảng tên Thung Lũng Tình Yêu giữa đồi thông", altEn: "The lake and sign at the Valley of Love among pine hills" },
  { l: hoXuanHuong, w: 649, vi: "Hồ Xuân Hương lúc lên đèn", en: "Xuan Huong Lake at dusk", altVi: "Hồ Xuân Hương và vòng xoay lúc chiều tối, đèn xe sáng thành vệt", altEn: "Xuan Huong Lake and the roundabout at dusk with light trails" },
  { l: tltyThuyen, w: 588, vi: "Đạp thuyền ở Thung Lũng Tình Yêu", en: "Pedal boats at the Valley of Love", altVi: "Thuyền đạp trên hồ ở Thung Lũng Tình Yêu", altEn: "Pedal boats on the lake at the Valley of Love" },
];

/** Dải banner đầu trang chủ: vuốt ngang, tự chuyển sau 5 giây, dừng khi người dùng đang chạm */
export const Banners: FC = () => {
  const box = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const hold = useRef(false);
  // Bấm ảnh để xem lớn; trong lúc xem thì băng chuyền dừng và đi theo ảnh đang xem để khi đóng ảnh thu về đúng chỗ
  const photos: LightboxPhoto[] = BANNERS.map((b) => ({ src: b.l, srcSet: b.s ? b.s + " 720w, " + b.l + " " + b.w + "w" : undefined, alt: tr(b.altVi, b.altEn), title: tr(b.vi, b.en), sub: tr("Đà Lạt có gì vui?", "What's on in Da Lat?") }));
  const viewing = useRef(false);
  const lb = useLightbox(photos, {
    onOpenChange: (on) => {
      viewing.current = on;
    },
    onIndex: (i) => {
      const el = box.current;
      if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "auto" });
    },
  });
  const go = (i: number) => {
    const el = box.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onScroll = () => setIdx(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", onScroll, { passive: true });
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = still
      ? 0
      : window.setInterval(() => {
          if (hold.current || viewing.current || document.hidden) return;
          const next = (Math.round(el.scrollLeft / Math.max(1, el.clientWidth)) + 1) % BANNERS.length;
          el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
        }, 5000);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.clearInterval(t);
    };
  }, []);
  return (
    <div className="bn" role="region" aria-roledescription={tr("băng chuyền", "carousel")} aria-label={tr("Đà Lạt có gì vui?", "What's on in Da Lat?")}>
      <div
        className="bn-track u061"
        ref={box}
        onTouchStart={() => (hold.current = true)}
        onTouchEnd={() => window.setTimeout(() => (hold.current = false), 4000)}
        onMouseEnter={() => (hold.current = true)}
        onMouseLeave={() => (hold.current = false)}
      >
        {BANNERS.map((b, i) => (
          <figure className="bn-slide" key={b.l}>
            <button className="u061-th is-flat" {...lb.thumb(i)}>
              <img src={b.l} srcSet={b.s ? b.s + " 720w, " + b.l + " " + b.w + "w" : undefined} sizes={b.s ? "(min-width: 900px) 960px, 100vw" : undefined} alt={tr(b.altVi, b.altEn)} width={1280} height={720} loading={i === 0 ? "eager" : "lazy"} draggable={false} />
            </button>
            <figcaption style={{ pointerEvents: "none" }}>
              <i>{tr("Đà Lạt có gì vui?", "What's on in Da Lat?")}</i>
              <b>{tr(b.vi, b.en)}</b>
            </figcaption>
          </figure>
        ))}
      </div>
      <Petals />
      <div className="bn-dots">
        {BANNERS.map((b, i) => (
          <button key={b.l} type="button" className={i === idx ? "on" : ""} aria-label={"Banner " + (i + 1) + ": " + tr(b.vi, b.en)} aria-current={i === idx} onClick={() => go(i)} />
        ))}
      </div>
      {lb.lightbox}
    </div>
  );
};
