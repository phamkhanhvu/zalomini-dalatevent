import React, { FC, useEffect, useState } from "react";
import "../css/app-bar.css";
import { IS_NATIVE } from "../utils/device";
import { hasConsentChoice, onConsent } from "../platform/consent";
import { track } from "../platform/stats";
import { tr } from "../i18n";

/** App Store của DalatEvent, gắn nhãn ct=web_bar để biết lượt tải đến từ dải này.
    App Store tự hiện nút "Mở" nếu máy đã cài app, "Nhận" nếu chưa. */
const STORE_URL = "https://apps.apple.com/app/apple-store/id6838873847?pt=129863953&ct=web_bar&mt=8";
const ICON = "/apple-touch-icon.png";
const KEY = "de-appbar-off";
/** Khách đóng dải (hoặc đã bấm tải) thì 7 ngày sau mới hiện lại */
const QUIET_MS = 7 * 24 * 3600 * 1000;

/**
 * Có nên hiện dải mời tải/mở app không:
 * - chỉ trên website, không hiện trong app cài trên máy;
 * - chỉ trên iPhone/iPad: Google Play chưa công khai nên Android chưa hiện;
 * - không hiện trong Safari trên iPhone: ở đó Safari đã có dải Smart App Banner của Apple (thẻ apple-itunes-app trong index.html),
 *   tự hiện nút Mở hoặc Tải; dải này dành cho Chrome, Facebook, Zalo, Messenger... trên iPhone, nơi dải của Apple không có.
 */
export function wantAppBar(ua: string): boolean {
  const ios = /iPhone|iPad|iPod/.test(ua);
  if (!ios) return false;
  const safari = /Safari\//.test(ua) && /Version\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|FB_IAB|Instagram|Zalo|Line\/|TikTok|musical_ly|Messenger/i.test(ua);
  return !safari;
}

const quiet = () => {
  try {
    const t = Number(window.localStorage.getItem(KEY) || 0);
    return t > 0 && Date.now() - t < QUIET_MS;
  } catch {
    return false;
  }
};
const hush = () => {
  try {
    window.localStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* không lưu được thì lần sau hiện lại */
  }
};

/** Dải nhỏ phía trên thanh điều hướng dưới: mời tải hoặc mở app DalatEvent. Chiếm chỗ riêng, không che nội dung trang. */
export const AppBar: FC = () => {
  const [show, setShow] = useState(false);
  useEffect(() => {
    // ?appbar=1 trên địa chỉ: luôn hiện, để xem thử dải trên máy tính
    const force = /[?&]appbar=1\b/.test(window.location.search);
    if (IS_NATIVE || typeof navigator === "undefined" || (!force && (!wantAppBar(navigator.userAgent) || quiet()))) return;
    let t = 0;
    // Chờ khách chọn xong trong hộp cookie để hai hộp không chồng nhau
    const go = () => {
      t = window.setTimeout(() => setShow(true), 1200);
    };
    if (hasConsentChoice()) {
      go();
      return () => window.clearTimeout(t);
    }
    const off = onConsent(() => {
      off();
      go();
    });
    return () => {
      off();
      window.clearTimeout(t);
    };
  }, []);
  if (!show) return null;
  const close = () => {
    hush();
    setShow(false);
  };
  const open = () => {
    track("app_store", "web_bar");
    hush();
    window.setTimeout(() => setShow(false), 400);
  };
  return (
    <aside className="apb" aria-label={tr("App DalatEvent", "DalatEvent app")}>
      <button type="button" className="apb-x" aria-label={tr("Đóng", "Close")} onClick={close}>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <path d="M3 3l6 6M9 3l-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>
      <img className="apb-ic" src={ICON} alt="" width={44} height={44} />
      <span className="apb-t">
        <b>{tr("Xem đầy đủ trên app DalatEvent", "See more in the DalatEvent app")}</b>
        <i>{tr("Lịch Festival, show, ưu đãi và nhắc giờ", "Festival guide, shows, deals and reminders")}</i>
      </span>
      <a className="apb-go" href={STORE_URL} target="_blank" rel="noopener" onClick={open}>
        {tr("Tải / Mở", "Get / Open")}
      </a>
    </aside>
  );
};
