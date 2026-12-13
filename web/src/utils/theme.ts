/**
 * Chế độ sáng / tối của trang chính. Mặc định luôn là nền sáng nhiều màu; chỉ tối khi người dùng bấm nút ngày–đêm.
 * Lựa chọn lưu trên máy ("dlev.theme") và gắn vào <html data-theme="dark">. Trang quản trị không dùng nền tối.
 */
export type Theme = "light" | "dark";
const KEY = "dlev.theme";
export const THEME_EVENT = "dlev-theme";

export function readTheme(): Theme {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch (e) {
    return "light";
  }
}

/** Trang quản trị (#/quan-tri) luôn sáng */
const onAdmin = () => typeof window !== "undefined" && /^#\/quan-tri(\?|$)/.test(window.location.hash);

export function applyTheme(t: Theme) {
  if (typeof document === "undefined") return;
  if (onAdmin()) t = "light";
  const root = document.documentElement;
  if (t === "dark") root.setAttribute("data-theme", "dark");
  else root.removeAttribute("data-theme");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    if (!meta.hasAttribute("data-light")) meta.setAttribute("data-light", meta.getAttribute("content") || "");
    meta.setAttribute("content", t === "dark" ? "#0b1024" : meta.getAttribute("data-light") || "");
  }
}

export function setTheme(t: Theme) {
  try {
    if (t === "dark") window.localStorage.setItem(KEY, "dark");
    else window.localStorage.removeItem(KEY);
  } catch (e) {
    /* bỏ qua */
  }
  applyTheme(t);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(THEME_EVENT));
}

/** Gọi sớm nhất có thể (trước khi vẽ) để không chớp nền sáng khi người dùng đã chọn tối */
export function initTheme() {
  applyTheme(readTheme());
  if (typeof window !== "undefined") window.addEventListener("hashchange", () => applyTheme(readTheme()));
}
