import React, { FC, useState } from "react";
import { openUrl } from "../utils/device";
import { tr } from "../i18n";

/** Bản đồ mai anh đào của Dalat Map (dalatmap.com), nhúng nguyên trang: điểm đang nở, check-in, báo hoa */
export const CHERRY_MAP_URL = "https://dalatmap.com/ban-do-mai-anh-dao/";

/** Bản đồ nhúng thẳng trên trang chủ. Lớp phủ "chạm để dùng" tránh bản đồ giữ mất thao tác cuộn trang */
export const CherryMapEmbed: FC<{ onExpand: () => void }> = ({ onExpand }) => {
  const [live, setLive] = useState(false);
  return (
    <section className="cm-embed" aria-label={tr("Bản đồ mai anh đào", "Cherry blossom map")}>
      <div className="cm-embed-bar">
        <b>🌸 {tr("Bản đồ mai anh đào", "Cherry blossom map")}</b>
        <button type="button" className="cm-embed-x" onClick={onExpand}>{tr("Toàn màn hình", "Full screen")}</button>
      </div>
      <div className="cm-embed-frame">
        <iframe title={tr("Bản đồ mai anh đào Đà Lạt", "Da Lat cherry blossom map")} src={CHERRY_MAP_URL} loading="lazy" allow="geolocation; fullscreen" referrerPolicy="strict-origin-when-cross-origin" />
        {!live && (
          <button type="button" className="cm-embed-tap" onClick={() => setLive(true)}>
            <span>{tr("Chạm để dùng bản đồ", "Tap to use the map")}</span>
          </button>
        )}
      </div>
    </section>
  );
};

const CherryMapPage: FC = () => {
  const [ready, setReady] = useState(false);
  return (
    <div className="scroll page cm-page">
      <header className="top cm-head">
        <p className="eyebrow">{tr("Mùa mai anh đào · Dalat Map", "Cherry blossom season · Dalat Map")}</p>
          <h1 className="h1">{tr("Bản đồ mai anh đào", "Cherry blossom map")}</h1>
        <button type="button" className="fb fb-sm cm-open" onClick={() => openUrl(CHERRY_MAP_URL)}>{tr("Mở toàn trang", "Open full page")}</button>
      </header>
      <div className="cm-frame">
        {!ready && <p className="cm-load muted small">{tr("Đang tải bản đồ…", "Loading the map…")}</p>}
        <iframe
          title={tr("Bản đồ mai anh đào Đà Lạt", "Da Lat cherry blossom map")}
          src={CHERRY_MAP_URL}
          loading="eager"
          allow="geolocation; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => setReady(true)}
        />
      </div>
      <p className="muted small pad cm-note">{tr("Dữ liệu điểm hoa do Dalat Map và người xem check-in cập nhật.", "Blossom spots are kept up to date by Dalat Map and visitor check-ins.")}</p>
    </div>
  );
};

export default CherryMapPage;
