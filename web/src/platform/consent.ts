/**
 * Lựa chọn về lưu trữ trên trình duyệt của khách (hộp cookie hiện lần đầu, mở lại ở trang Quyền riêng tư).
 * - Cần thiết: luôn bật (đăng nhập, ngôn ngữ, lịch trình đã lưu, ưu đãi đã xem).
 * - Thống kê: đếm số lần ẩn danh (platform/stats.ts). Mặc định tắt; chỉ gửi khi khách bật.
 * - Tiếp thị: Meta Pixel, chỉ có trên trang dalatevent.com/app. Mặc định tắt; chỉ nạp khi khách bật.
 * Chỉ ghi trên máy khách (localStorage "de-consent"), không gửi đi đâu.
 * Trong app cài trên máy (iOS, Android) không có hộp cookie: đếm ẩn danh luôn bật, như đã ghi ở trang Quyền riêng tư.
 */
import { IS_NATIVE } from "../utils/device";

export const CONSENT_KEY = "de-consent";
export const CONSENT_EVENT = "de-consent";
/** Phát sự kiện này để mở lại hộp cookie (nút ở trang Quyền riêng tư) */
export const CONSENT_OPEN_EVENT = "de-consent-open";
export const openConsent = (): void => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(CONSENT_OPEN_EVENT));
};
export interface Consent {
  /** Thống kê ẩn danh */
  a: boolean;
  /** Tiếp thị (Meta Pixel trên trang /app) */
  m: boolean;
  /** Lúc chọn */
  t: number;
}

/** Lựa chọn đã lưu, hoặc null nếu khách chưa chọn */
export function consentChoice(): Consent | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(CONSENT_KEY) || "null");
    if (v && typeof v.a === "boolean" && typeof v.m === "boolean") return { a: v.a, m: v.m, t: typeof v.t === "number" ? v.t : 0 };
  } catch {
    /* không đọc được: coi như chưa chọn */
  }
  return null;
}

/** Khách đã chọn trong hộp cookie chưa (các hộp khác chờ tới lúc này mới hiện) */
export const hasConsentChoice = (): boolean => consentChoice() !== null;

/** Có được đếm thống kê ẩn danh không: trên website chỉ khi khách đã bật Thống kê; trong app luôn đếm */
export function analyticsAllowed(): boolean {
  if (typeof window === "undefined") return false;
  // App cài trên máy: chỉ đếm số lần theo ngày và nền tảng, không mã người dùng hay thiết bị, không theo dõi
  if (IS_NATIVE) return true;
  const c = consentChoice();
  return c ? c.a : false;
}

export function saveConsent(a: boolean, m: boolean): void {
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ a, m, t: Date.now() }));
  } catch {
    /* không lưu được: lần sau hỏi lại */
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/** Gọi fn khi khách vừa chọn xong trong hộp cookie. Trả về hàm hủy. */
export function onConsent(fn: () => void): () => void {
  window.addEventListener(CONSENT_EVENT, fn);
  return () => window.removeEventListener(CONSENT_EVENT, fn);
}

/** Hộp cookie đang hiện và chờ khách chọn (components/consent.tsx bật cờ này lúc lên lịch hiện hộp) */
let bannerUp = false;
export const setConsentBannerUp = (v: boolean): void => {
  bannerUp = v;
};
export const consentPending = (): boolean => bannerUp && !hasConsentChoice();

/** Chạy fn sau khi khách chọn xong trong hộp cookie (chạy ngay nếu không có hộp đang chờ). Trả về hàm hủy. */
export function afterConsent(fn: () => void): () => void {
  if (!consentPending()) {
    fn();
    return () => undefined;
  }
  const off = onConsent(() => {
    off();
    fn();
  });
  return off;
}
