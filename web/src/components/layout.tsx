import React, { FC, useEffect, useState } from "react";
import { initPush } from "../platform/push";
import { track } from "../platform/stats";
import { Route, Routes, useLocation } from "react-router";
import { Navigation, useWebTabBar } from "./navigation";
import HomePage from "../pages/home";
import ProgramPage from "../pages/program";
import MapPage from "../pages/map";
import SavedPage from "../pages/saved";
import ShowsPage from "../pages/shows";
import EmbedPage from "../pages/embed";
import EmbedInfoPage from "../pages/embed-info";
import PrivacyPage from "../pages/privacy";
import PlacePage from "../pages/place";
import PassportPage from "../pages/passport";
import AssistantPage from "../pages/assistant";
import DealsPage from "../pages/deals";
import WeatherPage from "../pages/weather";
const PhotosPage = React.lazy(() => import("../pages/photos"));
const BannersPage = React.lazy(() => import("../pages/banners"));
const CherryMapPage = React.lazy(() => import("../pages/cherry-map"));
import { ToplistPage, ToplistDetailPage } from "../pages/toplist";
import SubmitEventPage from "../pages/submit-event";
import PartnerPage from "../pages/partner";
import TermsPage from "../pages/terms";

// Trang quản trị chỉ vài người dùng: tách thành tệp riêng, khách thường không phải tải
const AdminPage = React.lazy(() => import("../pages/admin"));
import { getData } from "../data/store";
import { AccountButton, AccountSheet } from "./account-panel";
import { AssistantFab } from "./assistant-fab";
import { DealsPopup } from "./deals-popup";
import { ThemeToggle } from "./theme-toggle";
import { TopSearch } from "./top-search";
import { NotifBell } from "./notif-bell";
import { Consent } from "./consent";
import { EventPopup } from "./event-popup";
import { AppBar } from "./app-bar";
import { isEn, setLang, tr } from "../i18n";

/** Nút đổi ngôn ngữ nhanh: đang tiếng Việt thì ghi EN, đang tiếng Anh thì ghi VI.
    Trang chủ để góc trái; các trang khác để cạnh chuông, ẩn trên màn hình hẹp (khi đó dùng ô chọn trong bảng tài khoản). */
const LangButton: FC<{ narrowHide?: boolean }> = ({ narrowHide }) => (
  <button type="button" className={"lang-top" + (narrowHide ? " lang-top-wide" : "")} onClick={() => setLang(isEn() ? "vi" : "en")} aria-label={tr("Switch to English", "Chuyển sang tiếng Việt")} lang={isEn() ? "vi" : "en"}>
    {isEn() ? "VI" : "EN"}
  </button>
);

/* Chọn ngôn ngữ: ô chọn Tiếng Việt / English (#031, components/lang-select.tsx) nằm đầu bảng tài khoản (nút góc trên bên phải),
   thay cho nút VI/EN trước đây ở thanh đầu trang, để thanh đầu trang có chỗ cho chuông thông báo trên màn hình điện thoại. */

const ScrollTop: FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    document.querySelectorAll(".scroll").forEach((el) => (el.scrollTop = 0));
    // Đếm lượt xem theo trang (chỉ tên trang, không kèm gì khác)
    const parts = pathname.split("/").filter(Boolean);
    track("view", parts[0] || "home");
    if (parts[0] === "top-list" && parts[1]) track("toplist", parts[1]);
  }, [pathname]);
  return null;
};

/** Dải báo đang xem ngoại tuyến, kèm ngày dữ liệu được cập nhật gần nhất */
const OfflineBar: FC = () => {
  const [off, setOff] = useState(() => typeof navigator !== "undefined" && navigator.onLine === false);
  useEffect(() => {
    const on = () => setOff(false);
    const no = () => setOff(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", no);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", no);
    };
  }, []);
  if (!off) return null;
  const d = getData().happening.updated_label;
  return <div className="offline" role="status">{tr("Đang xem ngoại tuyến", "Offline")}{d ? tr(" · dữ liệu cập nhật đến ", " · data as of ") + d : ""}</div>;
};

export const Layout: FC = () => {
  // Bấm vào thông báo ưu đãi thì mở đúng trang; chỉ có tác dụng trong app cài trên máy
  useEffect(() => initPush(), []);
  const { pathname } = useLocation();
  // Điện thoại (website và app) dùng thanh dưới có khía (#041); màn hình rộng giữ thanh menu trên đầu
  const webBar = useWebTabBar();
  // Khung nhúng trên website của đối tác: chỉ có danh sách, không có thanh điều hướng
  if (pathname === "/nhung") return <EmbedPage />;
  // Trang quản trị dùng khung riêng (kiểu Soft UI), không có thanh điều hướng của trang khách
  if (pathname === "/quan-tri") return (
    <>
      <React.Suspense fallback={<p className="muted pad" style={{ paddingTop: 40, textAlign: "center" }}>{tr("Đang tải…", "Loading…")}</p>}><AdminPage /></React.Suspense>
      <AccountSheet />
    </>
  );
  return (
  <div className={"shell" + (webBar ? " u041-shell" : "")}>
    <OfflineBar />
    <ScrollTop />
    <div className="shell-main">
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/chuong-trinh" element={<ProgramPage />} />
        <Route path="/show" element={<ShowsPage />} />
        <Route path="/ban-do" element={<MapPage />} />
        <Route path="/da-luu" element={<SavedPage />} />
        <Route path="/lich-trinh" element={<SavedPage />} />
        <Route path="/nhung-lich" element={<EmbedInfoPage />} />
        <Route path="/quyen-rieng-tu" element={<PrivacyPage />} />
        <Route path="/dia-diem/:id" element={<PlacePage />} />
        <Route path="/ho-chieu" element={<PassportPage />} />
        <Route path="/tro-ly" element={<AssistantPage />} />
        <Route path="/uu-dai" element={<DealsPage />} />
        <Route path="/thoi-tiet" element={<WeatherPage />} />
        <Route path="/tim-anh" element={<React.Suspense fallback={null}><PhotosPage /></React.Suspense>} />
        <Route path="/tim-anh/:id" element={<React.Suspense fallback={null}><PhotosPage /></React.Suspense>} />
        <Route path="/banner" element={<React.Suspense fallback={null}><BannersPage /></React.Suspense>} />
        <Route path="/mai-anh-dao" element={<React.Suspense fallback={null}><CherryMapPage /></React.Suspense>} />
        <Route path="/top-list" element={<ToplistPage />} />
        <Route path="/top-list/:id" element={<ToplistDetailPage />} />
        <Route path="/gui-su-kien" element={<SubmitEventPage />} />
        <Route path="/doi-tac" element={<PartnerPage />} />
        <Route path="/dieu-khoan" element={<TermsPage />} />
        <Route path="/quan-tri" element={<React.Suspense fallback={<p className="muted pad">{tr("Đang tải…", "Loading…")}</p>}><AdminPage /></React.Suspense>} />
        <Route path="*" element={<HomePage />} />
      </Routes>
      <AssistantFab />
    </div>
    {webBar && <AppBar />}
    <Navigation web={webBar} />
    {pathname === "/" && <div className="top-left"><LangButton /></div>}
    <div className="top-actions">
      <TopSearch />
      <ThemeToggle />
      <NotifBell />
      {pathname !== "/" && <LangButton narrowHide />}
      <AccountButton />
    </div>
    <AccountSheet />
    <DealsPopup />
    <Consent />
    <EventPopup />
  </div>
  );
};
