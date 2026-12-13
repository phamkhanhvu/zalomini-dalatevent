import React, { FC, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { onDataChange } from "../data/store";
import { CATEGORIES, CatId, FESTIVAL, PROGRAMS, STATS_2024 } from "../data/festival";
import m0 from "../static/img/that-san-may.jpg";
import m1 from "../static/img/that-vuon-hoa-thai-phien.jpg";
import m2 from "../static/img/that-cho-dem.jpg";
import m3 from "../static/img/that-show-lululola.jpg";
import m4 from "../static/img/that-tlty-thuyen.jpg";
import m5 from "../static/img/that-cafe-doi-thong.jpg";
import m6 from "../static/img/that-hai-dau.jpg";
import m7 from "../static/img/that-cam-trai.jpg";
import m8 from "../static/img/that-hoang-hon-doi-co.jpg";
import m9 from "../static/img/that-quang-truong.jpg";
import { ProgramViews, useProgView } from "../components/program-views";
import { Pager } from "../components/pager";
import { useProgramSheet } from "../components/use-program-sheet";
import { tr } from "../i18n";

/** Ảnh thật về Đà Lạt: ảnh anh Vũ gửi ngày 11.12.2026, ảnh show Mây Lang Thang, Lululola và ảnh trong Top list (data/toplist-img) */
const GALLERY = [
  { src: m0, alt: "Đón bình minh trên biển mây|Sunrise over a sea of clouds" },
  { src: m1, alt: "Cánh đồng cúc ở làng hoa Thái Phiên|Marigold fields at Thai Phien flower village" },
  { src: m2, alt: "Dạo chợ đêm Đà Lạt|A walk through Da Lat night market" },
  { src: m3, alt: "Đêm nhạc Lululola giữa đồi|A Lululola night show on the hill" },
  { src: m4, alt: "Đạp thuyền ở Thung Lũng Tình Yêu|Pedal boats at the Valley of Love" },
  { src: m5, alt: "Cà phê giữa rừng thông|Coffee in the pine forest" },
  { src: m6, alt: "Vườn dâu tây ở Đà Lạt|A strawberry farm in Da Lat" },
  { src: m7, alt: "Khu cắm trại Dalat Camp|Dalat Camp campsite" },
  { src: m8, alt: "Hoàng hôn trên đồi Thiên Phúc Đức|Sunset at Thien Phuc Duc hill" },
  { src: m9, alt: "Quảng trường Lâm Viên bên hồ Xuân Hương|Lam Vien Square by Xuan Huong Lake" },
];

/** Số chương trình mỗi trang (3 hàng trên màn hình rộng 2 cột) */
const PER = 6;

/** Chương trình do Hiệp hội Hoa Đà Lạt tổ chức (mã bắt đầu bằng "hh-" trong data/events.json) */
const isAssoc = (id: string) => id.startsWith("hh-");

const ProgramPage: FC = () => {
  const [cat, setCat] = useState<CatId | "all" | "hh">("all");
  const { sheet, openProgram, toggleSave, saved } = useProgramSheet();
  // Link có ?xem=<mã> (từ mã QR hoặc chia sẻ) mở thẳng chương trình đó
  const [params] = useSearchParams();
  const want = params.get("xem");
  const [tick, setTick] = useState(0);
  useEffect(() => onDataChange(() => setTick((n) => n + 1)), []);
  useEffect(() => {
    const p = want ? PROGRAMS.find((x) => x.id === want) : undefined;
    if (p) openProgram(p);
  }, [want, tick]);

  const list = useMemo(
    () =>
      PROGRAMS.filter((p) => cat === "all" || (cat === "hh" ? isAssoc(p.id) : p.cat === cat)).sort(
        (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()
      ),
    [cat, tick]
  );
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [cat]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const cur = Math.min(page, pages);
  const listTop = useRef<HTMLDivElement>(null);
  // Kiểu xem Lưới (thẻ) hoặc Danh sách (hàng gọn), nhớ trong máy; phân trang giữ nguyên ở cả hai kiểu
  const [view, setView] = useProgView();
  const toPage = (n: number) => {
    setPage(n);
    listTop.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div className="page page-col">
      <header className="top">
        <p className="eyebrow">{FESTIVAL.name} {FESTIVAL.edition} · {FESTIVAL.dateRange}</p>
        <h1 className="h1">{PROGRAMS.length}{tr(" chương trình, ", " programmes, ")}<em>{tr("một mùa hoa", "one flower season")}</em></h1>
        <div className="filters" role="tablist" aria-label={tr("Lọc theo loại chương trình", "Filter by type")}>
          <button type="button" role="tab" aria-selected={cat === "all"} className={"fb" + (cat === "all" ? " on" : "")} onClick={() => setCat("all")}>
            {tr("Tất cả", "All")}
          </button>
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={cat === c.id} className={"fb" + (cat === c.id ? " on" : "")} onClick={() => setCat(c.id)}>
              <i style={{ background: c.color }} />{c.label}
            </button>
          ))}
          {PROGRAMS.some((p) => isAssoc(p.id)) && (
            <button type="button" role="tab" aria-selected={cat === "hh"} className={"fb" + (cat === "hh" ? " on" : "")} onClick={() => setCat("hh")}>
              <i style={{ background: "#f0b429" }} />{tr("Hiệp hội Hoa", "Flower Association")}
            </button>
          )}
        </div>
      </header>
      <div className="scroll grow">
        <ProgramViews
          ref={listTop}
          items={list.slice((cur - 1) * PER, cur * PER)}
          total={list.length}
          view={view}
          onView={setView}
          saved={saved}
          onOpen={openProgram}
          onToggleSave={toggleSave}
        />
        <Pager page={cur} total={pages} onPage={toPage} />
        <p className="muted small pad foot">
          {tr("Theo cổng thông tin chính thức festivaldalat.lamdongtructuyen.vn và chương trình của Hiệp hội Hoa Đà Lạt. Lịch có thể thay đổi.", "Per the official portal festivaldalat.lamdongtructuyen.vn and the Dalat Flower Association's programme. Schedule may change.")}
        </p>
        <section className="sec sec-flush">
          <div className="sec-head pad">
            <h2 className="h2">{tr("Đà Lạt mùa hoa", "Da Lat in bloom")}</h2>
            <p className="muted small">{tr("Ảnh thật các trải nghiệm tại Đà Lạt.", "Real photos of things to do in Da Lat.")}</p>
          </div>
          <div className="gallery">
            {GALLERY.map((g) => (
              <figure key={g.alt}>
                <img src={g.src} alt={tr(g.alt.split("|")[0], g.alt.split("|")[1])} loading="lazy" />
                <figcaption>{tr(g.alt.split("|")[0], g.alt.split("|")[1])}</figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="band band-pink">
          <p className="eyebrow">{tr("Nhìn lại kỳ X · 2024", "Looking back · 10th edition, 2024")}</p>
          <h2 className="h2">{tr("Quy mô Festival Hoa Đà Lạt 2024", "Da Lat Flower Festival 2024 in numbers")}</h2>
          <div className="stats">
            {STATS_2024().map((s) => (
              <div key={s.label}>
                <b>{s.value}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
          <p className="muted small">{tr("Nguồn: ", "Sources: ")}Thời báo Tài chính Việt Nam, VOV, Báo Văn hóa, Sài Gòn Giải Phóng.</p>
        </section>
      </div>
      {sheet}
    </div>
  );
};

export default ProgramPage;
