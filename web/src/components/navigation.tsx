import React, { FC, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { BottomNavigation } from "../ui";
import { tr } from "../i18n";
import { IS_NATIVE } from "../utils/device";
import { useNotifications } from "../utils/notifications";
import { IconBookmark, IconCalendar, IconHome, IconMusic, IconPin } from "./icons";
import { TabBar } from "./tab-bar";

const tabs = () => [
  { path: "/", label: tr("Trang chủ", "Home"), icon: <IconHome /> },
  { path: "/chuong-trinh", label: "Festival", icon: <IconCalendar /> },
  { path: "/show", label: tr("Show diễn", "Shows"), icon: <IconMusic /> },
  { path: "/ban-do", label: tr("Bản đồ", "Map"), icon: <IconPin /> },
  { path: "/da-luu", label: tr("Lịch trình", "My plan"), icon: <IconBookmark />, activeIcon: <IconBookmark filled /> },
];

const WIDE = "(min-width: 900px)";
const isWide = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(WIDE).matches;

/**
 * Thanh có khía (#041) chỉ dùng trên website, màn hình hẹp. App iOS và màn hình rộng (thanh nằm trên đầu trang) giữ thanh cũ.
 * Bố cục dùng hàm này để biết có cần chừa chỗ cho nút tròn nhô lên không.
 */
export function useWebTabBar(): boolean {
  const [wide, setWide] = useState(isWide);
  useEffect(() => {
    if (IS_NATIVE || !window.matchMedia) return;
    const mq = window.matchMedia(WIDE);
    const on = () => setWide(mq.matches);
    on();
    if (mq.addEventListener) mq.addEventListener("change", on);
    else mq.addListener(on);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", on);
      else mq.removeListener(on);
    };
  }, []);
  return !IS_NATIVE && !wide;
}

/** Thanh mới chỉ trên website (điện thoại): số chưa đọc của chuông thông báo hiện ở mục Trang chủ */
const WebTabBar: FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { unread } = useNotifications();
  // Trang /lich-trinh cũng là trang Lịch trình
  const active = pathname === "/lich-trinh" ? "/da-luu" : pathname;
  const items = tabs().map((t) => ({
    key: t.path,
    label: t.label,
    icon: t.icon,
    badge: t.path === "/" ? unread : 0,
    badgeLabel: t.path === "/" ? unread + tr(" thông báo chưa đọc", " unread notifications") : undefined,
  }));
  return <TabBar items={items} active={items.some((t) => t.key === active) ? active : null} onChange={(key) => navigate(key)} label={tr("Điều hướng chính", "Main navigation")} />;
};

/** web: kết quả useWebTabBar() do bố cục truyền xuống (để chỉ đo màn hình một chỗ) */
export const Navigation: FC<{ web?: boolean }> = ({ web = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  if (web) return <WebTabBar />;
  return (
    <BottomNavigation id="footer" activeKey={location.pathname} onChange={(key) => navigate(key)}>
      {tabs().map((t) => (
        <BottomNavigation.Item key={t.path} label={t.label} icon={t.icon} activeIcon={t.activeIcon} />
      ))}
    </BottomNavigation>
  );
};
