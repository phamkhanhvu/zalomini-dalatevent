import React, { FC, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { BannerItem, bannerUrl, fetchBanners } from "../utils/banners";
import { PROGRAMS, Program } from "../data/festival";
import { statusOf } from "../utils/time";
import { tr } from "../i18n";

/**
 * Dải banner trên trang chủ: ưu đãi đang chạy và các chương trình Festival sắp/đang diễn ra,
 * dùng ảnh banner tự tạo (khổ ngang). Vuốt ngang, tự chuyển, bấm mở chi tiết.
 */
export const BannerReel: FC<{ onOpenProgram: (p: Program) => void }> = ({ onOpenProgram }) => {
  const navigate = useNavigate();
  const [list, setList] = useState<BannerItem[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const hold = useRef(false);
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    fetchBanners().then(setList).catch(() => setList([]));
  }, []);

  const now = Date.now();
  const deals = list.filter((b) => b.type === "deal");
  const progs = PROGRAMS.filter((p) => statusOf(p, now) !== "ended")
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((p) => ({ p, b: list.find((x) => x.type === "event" && x.id === p.id) }))
    .filter((x): x is { p: Program; b: BannerItem } => !!x.b)
    .slice(0, 8);
  const slides: { key: string; src: string; alt: string; open: () => void }[] = [
    ...deals.map((b) => ({ key: b.id, src: bannerUrl(b.files.ngang), alt: b.title, open: () => navigate("/uu-dai?d=" + encodeURIComponent(b.id.replace(/^uu-dai-/, ""))) })),
    ...progs.map(({ p, b }) => ({ key: b.id, src: bannerUrl(b.files.ngang), alt: p.title, open: () => onOpenProgram(p) })),
  ];
  const n = slides.length;

  useEffect(() => {
    if (n < 2) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => {
      const el = box.current;
      if (!el || hold.current) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % n;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    }, 5000);
    return () => window.clearInterval(t);
  }, [n]);

  if (n === 0) return null;
  return (
    <section className="reel" aria-label={tr("Ưu đãi và chương trình sắp diễn ra", "Deals and upcoming programmes")} aria-roledescription="carousel">
      <div
        className="reel-track"
        ref={box}
        onScroll={(e) => setIdx(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        onPointerDown={() => (hold.current = true)}
        onPointerUp={() => window.setTimeout(() => (hold.current = false), 6000)}
      >
        {slides.map((s, i) => (
          <button key={s.key} type="button" className="reel-slide" aria-label={s.alt} onClick={s.open}>
            <img src={s.src} alt={s.alt} width={1200} height={630} loading={i < 2 ? "eager" : "lazy"} />
          </button>
        ))}
      </div>
      {n > 1 && (
        <div className="reel-dots" aria-hidden="true">
          {slides.map((s, i) => <span key={s.key} className={i === idx ? "on" : ""} />)}
        </div>
      )}
    </section>
  );
};
