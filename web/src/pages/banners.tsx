import React, { FC, useEffect, useState } from "react";
import { BANNER_ZIP, BannerItem, BannerSize, bannerUrl, fetchBanners } from "../utils/banners";
import { openUrl } from "../utils/device";
import { tr } from "../i18n";

const SIZES: { key: BannerSize; label: () => string }[] = [
  { key: "vuong", label: () => tr("Vuông 1:1", "Square 1:1") },
  { key: "doc", label: () => tr("Dọc 4:5", "Portrait 4:5") },
  { key: "ngang", label: () => tr("Ngang", "Landscape") },
];

/** Thư viện banner chương trình Festival và ưu đãi Dalat Deals, tự cập nhật theo dữ liệu */
const BannersPage: FC = () => {
  const [list, setList] = useState<BannerItem[] | null>(null);
  const [err, setErr] = useState(false);
  const [tab, setTab] = useState<"event" | "deal">(() => (location.hash.includes("loai=uu-dai") ? "deal" : "event"));
  useEffect(() => {
    fetchBanners().then(setList).catch(() => setErr(true));
  }, []);
  const shown = (list || []).filter((b) => b.type === tab);
  return (
    <div className="scroll page">
      <header className="top">
        <p className="eyebrow">{tr("Banner tải về", "Downloadable banners")}</p>
        <h1 className="h1">{tr("Banner ", "Festival ")}<em>{tr("Festival & ưu đãi", "& deal banners")}</em></h1>
        <p className="muted">{tr("Banner tự cập nhật theo lịch chương trình và ưu đãi đang chạy. Dùng tự do để đăng bài, chạy quảng cáo hoặc chia sẻ. Bấm một khổ để mở ảnh rồi lưu về máy.", "Banners update automatically with the programme and live deals. Free to post, advertise or share. Tap a size to open the image, then save it.")}</p>
        <div className="bn-tabs" role="tablist">
          <button type="button" role="tab" aria-selected={tab === "event"} className={"fb fb-sm" + (tab === "event" ? " on" : "")} onClick={() => setTab("event")}>{tr("Chương trình", "Programme")}</button>
          <button type="button" role="tab" aria-selected={tab === "deal"} className={"fb fb-sm" + (tab === "deal" ? " on" : "")} onClick={() => setTab("deal")}>{tr("Ưu đãi", "Deals")}</button>
          <button type="button" className="btn btn-line bn-zip" onClick={() => openUrl(BANNER_ZIP)}>{tr("Tải tất cả (.zip)", "Download all (.zip)")}</button>
        </div>
      </header>
      <section className="sec">
        {list === null && !err && <p className="muted">{tr("Đang tải…", "Loading…")}</p>}
        {err && <p className="muted">{tr("Chưa tải được banner, bạn thử lại sau nhé.", "Couldn't load banners, please try again later.")}</p>}
        {list && shown.length === 0 && <p className="muted">{tab === "deal" ? tr("Hiện chưa có ưu đãi đang chạy.", "No live deals right now.") : tr("Chưa có banner.", "No banners yet.")}</p>}
        <ul className="bn-grid">
          {shown.map((b) => (
            <li key={b.id} className="bn-item">
              <button type="button" className="bn-img" onClick={() => openUrl(bannerUrl(b.files.vuong))} aria-label={b.title}>
                <img src={bannerUrl(b.files.vuong)} alt={b.title} loading="lazy" width={1080} height={1080} />
              </button>
              <b className="bn-title">{b.title}</b>
              {b.when && <span className="muted bn-when">{b.when}</span>}
              <div className="bn-sizes">
                {SIZES.map((s) => (
                  <button key={s.key} type="button" className="fb fb-sm" onClick={() => openUrl(bannerUrl(b.files[s.key]))}>{s.label()}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
export default BannersPage;
