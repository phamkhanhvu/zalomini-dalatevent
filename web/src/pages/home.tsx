import React, { FC, useEffect, useMemo, useRef, useState } from "react";
import passportArt from "../static/img/passport-160.webp";
import { useNavigate } from "react-router";
import { useSnackbar } from "../ui";
import { FESTIVAL, PROGRAMS } from "../data/festival";
import { onDataChange } from "../data/store";
import { countdown, statusOf } from "../utils/time";
import { IS_NATIVE, shareText } from "../utils/device";
import { shareFail } from "../utils/platform";
import { Agenda } from "../components/agenda";
import { SearchBox } from "../components/search-box";
import { Banners } from "../components/banners";
import { useProgramSheet } from "../components/use-program-sheet";
import { IconArrow, IconBookmark, IconCalendar, IconCamera, IconCompass, IconGlobe, IconImage, IconPin, IconShare } from "../components/icons";

import f1 from "../static/img/that-vuon-hoa-thai-phien.jpg";
import f2 from "../static/img/that-show-may-lang-thang.jpg";
import f3 from "../static/img/that-cho-dem.jpg";
import logoImg from "../static/img/dalatevent-logo.png";
import { DealsBanner } from "../components/deals-banner";
import { BannerReel } from "../components/banner-reel";
import { PosterStrip } from "../components/poster-strip";
import { fetchPublicDeals, newDealIds, onDealsSeen } from "../platform/deals";
import { WeatherCard } from "../components/weather-card";
import { ToplistBanner } from "../components/toplist-banner";
import { GameBanner, SubmitEventCard } from "../components/game-banner";
import { AdBanner } from "../components/ad-banner";
import { UpdateBanner } from "../components/update-banner";
import { tr } from "../i18n";
import { heroIntro } from "../utils/motion";
import { CountNum, CountText } from "../components/count-num";
import { ClosingCta } from "../components/closing-cta";
import { LightboxPhoto, useLightbox } from "../components/lightbox";

const FEAT_CLS = ["feat-a", "feat-b", "feat-c"];


const HomePage: FC = () => {
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const { sheet, openProgram } = useProgramSheet();
  const [tick, setTick] = useState(0);
  // Số ưu đãi khách chưa thấy, để gắn chấm đỏ ở nút Ưu đãi
  const [newDeals, setNewDeals] = useState(0);
  useEffect(() => {
    let live = true;
    const count = () =>
      fetchPublicDeals()
        .then((l) => live && setNewDeals(newDealIds(l).length))
        .catch(() => undefined);
    count();
    const off = onDealsSeen(count);
    return () => {
      live = false;
      off();
    };
  }, []);
  useEffect(() => onDataChange(() => setTick((n) => n + 1)), []);
  const [minute, setMinute] = useState(() => Math.floor(Date.now() / 60000));
  useEffect(() => {
    const t = window.setInterval(() => setMinute(Math.floor(Date.now() / 60000)), 60000);
    return () => window.clearInterval(t);
  }, []);

  // Mọi con số dưới đây tính từ dữ liệu (data/events.json), không viết cứng
  const cd = useMemo(() => countdown(FESTIVAL.opening, FESTIVAL.end, FESTIVAL.openingTentative), [tick, minute]);
  const total = PROGRAMS.length;
  const live = useMemo(() => PROGRAMS.filter((p) => statusOf(p) === "live").length, [tick, minute]);
  const done = useMemo(() => PROGRAMS.filter((p) => statusOf(p) === "ended").length, [tick, minute]);
  const others = Math.max(0, FESTIVAL.totalActivities - total);
  const heroRef = useRef<HTMLElement>(null);
  useEffect(() => heroIntro(heroRef.current), []);
  // Ba ảnh thật ở mục Sự kiện nổi bật: bấm để xem lớn, chú thích lấy từ mô tả ảnh, giữ dòng ghi chú về nguồn ảnh
  const featNote = tr("Ảnh thật về Đà Lạt, không phải ảnh chụp tại Festival năm nay.", "Real photos of Da Lat, not taken at this year's festival.");
  const featPhotos: LightboxPhoto[] = [
    { src: f1, alt: tr("Du khách dạo giữa cánh đồng cúc ở làng hoa Thái Phiên", "Visitors walking through marigold fields at Thai Phien flower village") },
    { src: f2, alt: tr("Sân khấu Mây Lang Thang về đêm", "The May Lang Thang stage at night") },
    { src: f3, alt: tr("Chợ đêm Đà Lạt lúc lên đèn", "Da Lat night market at dusk") },
  ].map((x) => ({ ...x, title: x.alt, sub: featNote }));
  const featLb = useLightbox(featPhotos);
  const toAgenda = () => document.getElementById("dang-dien-ra")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="scroll page">
      <div className="brand-stripe" aria-hidden="true" />
      <UpdateBanner />
      <header className="hero" ref={heroRef}>
        <div className="brand">
          <img className="brand-logo" src={logoImg} alt="DalatEvent.com" width={90} height={72} />
        </div>
        <h1 className="sr-only">{tr("Đà Lạt có gì vui?", "What's on in Da Lat?")}</h1>
        <Banners />
        <button type="button" className="fest-strip" onClick={() => navigate("/chuong-trinh")}>
          <span className="fest-flower" aria-hidden="true"><IconCalendar size={24} /></span>
          <span className="fest-text">
            <i>{FESTIVAL.name} {FESTIVAL.start.slice(0, 4)}</i>
            <b>{cd.big === "Đang diễn ra" ? tr("Đang diễn ra", "Happening now") : cd.big === "Đã bế mạc" ? tr("Đã bế mạc", "Closed") : tr(cd.big, cd.big.replace("Còn ", "").replace(" ngày", " days to go").replace("Ngày mai", "Tomorrow"))}</b>
          </span>
          <span className="fest-go">{tr("Xem lịch", "Schedule")}</span>
        </button>
        <p className="lead">{tr("Lễ hội, sự kiện và show diễn đang và sắp diễn ra tại Đà Lạt, cập nhật mỗi ngày.", "Festivals, events and live shows happening now and coming up in Da Lat, updated daily.")}</p>
        <SearchBox onOpenProgram={openProgram} />
        <button type="button" className="as-entry" onClick={() => navigate("/tro-ly")}>
          <span><b>{tr("Hôm nay đi đâu?", "Where to go today?")}</b><i>{tr("Nhắn kiểu \"tối nay hai người, thích nghe nhạc\" để có ngay một lịch trình", "Type something like \"tonight, two people, live music\" to get a plan instantly")}</i></span>
          <IconArrow size={20} />
        </button>
        <div className="quick">
          <button type="button" className="quick-btn quick-main" onClick={toAgenda}>
            <IconCompass size={22} /><span>{tr("Khám phá sự kiện", "Explore events")}</span>
          </button>
          <button type="button" className="quick-btn" onClick={() => navigate("/da-luu")}>
            <IconBookmark size={22} /><span>{tr("Xem lịch trình", "My plan")}</span>
          </button>
          <button type="button" className="quick-btn" onClick={() => navigate("/ban-do")}>
            <IconPin size={22} /><span>{tr("Mở bản đồ", "Open map")}</span>
          </button>
        </div>
        <BannerReel onOpenProgram={openProgram} />
        {(() => {
          const km = PROGRAMS.find((x) => x.posters && x.id === "khai-mac");
          return km && km.posters && Date.parse(km.end) > Date.now() ? (
            <PosterStrip posters={km.posters} title={tr("Nghệ sĩ đêm Khai mạc · 20.12", "Opening night line-up · 20.12")} onMore={() => openProgram(km)} moreLabel={tr("Chi tiết", "Details")} />
          ) : null;
        })()}
        <AdBanner />
        <DealsBanner />
        <ToplistBanner />
        <div className="trio">
          <GameBanner />
          <SubmitEventCard onOpen={() => navigate("/gui-su-kien")} />
          <WeatherCard />
        </div>
      </header>

      <Agenda onOpenProgram={openProgram} />

      <section className="sec">
        <button type="button" className="pass-card" onClick={() => navigate("/ho-chieu")}>
          <img className="pass-card-art" src={passportArt} alt="" width={56} height={71} />
          <span className="pass-card-text"><b>{tr("Hộ chiếu Đà Lạt", "Da Lat Passport")}</b><i>{tr("Đến nơi, đóng dấu, sưu tập đủ bộ dấu mộc của các địa điểm và chương trình.", "Visit, get stamped and collect the full set of stamps from venues and programmes.")}</i></span>
          <IconArrow size={20} />
        </button>
        <button type="button" className="pass-card ph-card" onClick={() => navigate("/tim-anh")}>
          <span className="ph-card-ico" aria-hidden="true"><IconCamera size={26} /></span>
          <span className="pass-card-text"><b>{tr("Tìm ảnh có bạn", "Find photos of you")}</b><i>{tr("Sau sự kiện, chụp một tấm selfie để tìm và tải những ảnh có mặt bạn.", "After an event, take a selfie to find and download the photos you're in.")}</i></span>
          <IconArrow size={20} />
        </button>
        <button type="button" className="pass-card ph-card bn-card" onClick={() => navigate("/banner")}>
          <span className="ph-card-ico" aria-hidden="true"><IconImage size={26} /></span>
          <span className="pass-card-text"><b>{tr("Banner Festival & ưu đãi", "Festival & deal banners")}</b><i>{tr("Tải banner từng chương trình và ưu đãi, tự cập nhật theo lịch, dùng để đăng bài hay chạy quảng cáo.", "Download a banner for each programme and deal, kept up to date, ready to post or advertise.")}</i></span>
          <IconArrow size={20} />
        </button>
      </section>

      <section className="sec feat" aria-labelledby="feat-h">
        <p className="eyebrow">{tr("Sự kiện nổi bật", "Featured")}{FESTIVAL.editionShort ? " · " + FESTIVAL.editionShort : ""}</p>
        <h2 className="h1" id="feat-h">{FESTIVAL.name} <em>{FESTIVAL.start.slice(0, 4)}</em></h2>
        {FESTIVAL.theme && <p className="lead">{FESTIVAL.theme}.</p>}
        <div className="feat-photos u061">
          {featPhotos.map((ph, i) => (
            <button key={ph.src} className={"u061-th " + FEAT_CLS[i]} {...featLb.thumb(i)}>
              <img src={ph.src} alt={ph.alt} loading={i === 2 ? "lazy" : undefined} />
            </button>
          ))}
          <div className="count">
            <b><CountText text={cd.big} /></b>
            <span>{cd.small}</span>
          </div>
        </div>
        <p className="muted small">{tr("Ảnh thật về Đà Lạt, không phải ảnh chụp tại Festival năm nay.", "Real photos of Da Lat, not taken at this year's festival.")}</p>
        <div className="tiles tiles-in">
          <div className="tile tile-pink">
            <span className="tile-k">{tr("Thời gian", "Dates")}</span>
            <b>{FESTIVAL.dateRange}</b>
            <span className="tile-s">{FESTIVAL.place}</span>
          </div>
          <div className="tile tile-mint">
            <span className="tile-k">{tr("Khai mạc", "Opening")}</span>
            <b>{FESTIVAL.openingLabel}</b>
            <span className="tile-s"><IconPin size={14} />{FESTIVAL.openingVenue}{FESTIVAL.openingTentative ? tr(" · dự kiến", " · tentative") : ""}</span>
          </div>
          <div className="tile tile-blue">
            <span className="tile-k">{tr("Quy mô", "Scale")}</span>
            <b><CountNum n={total} /> {tr("chương trình, hoạt động", "programmes & activities")}</b>
            <span className="tile-s">{others > 0 ? tr(`cùng ${others} hoạt động khác`, `plus ${others} other activities`) : tr("theo cổng chính thức", "per the official portal")}</span>
          </div>
          <div className="tile tile-yellow">
            <span className="tile-k">{tr("Trạng thái", "Status")}</span>
            <b>{live > 0 ? tr(`${live} đang diễn ra`, `${live} happening now`) : done === total && total > 0 ? tr("Đã kết thúc", "Finished") : tr("Chưa bắt đầu", "Not started yet")}</b>
            <span className="tile-s">{total - live - done} {tr("sắp tới", "upcoming")}{done > 0 ? tr(` · ${done} đã xong`, ` · ${done} done`) : ""}</span>
          </div>
        </div>
        <div className="cta cta-in">
          <button type="button" className="btn btn-ink btn-wide" onClick={() => navigate("/chuong-trinh")}>
            {tr(`Xem ${total} chương trình`, `See ${total} programmes`)} <IconArrow size={20} />
          </button>
        </div>
      </section>

      {!IS_NATIVE && (
        <div className="sec">
          <ClosingCta />
        </div>
      )}

      <section className="sec about">
        <footer className="foot">
          <div className="foot-brand">
            <img src={logoImg} alt="DalatEvent.com" width={60} height={48} />
            <span>
              <b>DalatEvent</b>
              <i>{tr("Cổng thông tin sự kiện Đà Lạt do Sense Group vận hành.", "Da Lat's events guide, run by Sense Group.")}</i>
            </span>
          </div>
          <div className="foot-acts">
            <button
              type="button"
              onClick={async () => {
                const ok = await shareText(tr(`Đà Lạt có gì vui? Lịch ${FESTIVAL.name} ${FESTIVAL.edition} (${FESTIVAL.dateRange}) và các show diễn tại Đà Lạt: ${FESTIVAL.website}`, `What's on in Da Lat? ${FESTIVAL.name} (${FESTIVAL.dateRange}) schedule and live shows in Da Lat: ${FESTIVAL.website}`), "DalatEvent");
                if (!ok) openSnackbar({ text: shareFail(), duration: 2200 });
              }}
            >
              <IconShare /><span>{tr("Chia sẻ", "Share")}</span>
            </button>
            <button type="button" onClick={() => navigate("/uu-dai")}>
              <IconBookmark /><span>{tr("Ưu đãi", "Offers")}{newDeals > 0 && <i className="new-dot" role="img" aria-label={tr(newDeals + " ưu đãi mới", newDeals + " new offers")} />}</span>
            </button>
            <button type="button" onClick={() => navigate("/gui-su-kien")}>
              <IconCompass size={22} /><span>{tr("Gửi sự kiện", "Submit event")}</span>
            </button>
            <button type="button" onClick={() => navigate("/nhung-lich")}>
              <IconGlobe /><span>{tr("Nhúng lịch", "Embed")}</span>
            </button>
          </div>
          <nav className="foot-links" aria-label={tr("Thông tin pháp lý", "Legal")}>
            <button type="button" onClick={() => navigate("/quyen-rieng-tu")}>{tr("Quyền riêng tư", "Privacy")}</button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => navigate("/dieu-khoan")}>{tr("Điều khoản", "Terms")}</button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => navigate("/doi-tac")}>{tr("Đối tác", "Partners")}</button>
            <span aria-hidden="true">·</span>
            <a href="https://www.sensegroup.vn" target="_blank" rel="noopener noreferrer">sensegroup.vn</a>
          </nav>
          <p className="foot-copy">© {new Date().getFullYear()} DalatEvent · Sense Group</p>
        </footer>
      </section>
      {sheet}
      {featLb.lightbox}
    </div>
  );
};

export default HomePage;
