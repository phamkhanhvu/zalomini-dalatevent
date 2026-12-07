/**
 * Hiệu ứng chuyển động cho site và app:
 * - các thẻ, mục hiện dần lên khi cuộn tới (GSAP), phần đang thấy sẵn lúc mở trang thì để nguyên, không nháy
 * - phần đầu trang chủ trượt vào nhẹ ở lần mở đầu tiên
 * - số đếm chạy (CountUp)
 * - pháo giấy khi lưu chương trình, gửi sự kiện, đóng dấu hộ chiếu, nhận ưu đãi (tsParticles confetti, chỉ tải khi cần)
 * Người dùng bật "giảm chuyển động" trong máy thì bỏ qua tất cả.
 */
import { gsap } from "gsap";

export const reduceMotion = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const REVEAL = [".pc", ".tile", ".pass-card", ".show-row", ".tl-place", ".tl-hot-card", ".tl-list", ".feat-photos", ".deals-banner", ".ad-banner", ".toplist-banner", ".game-banner", ".sec-head", ".h1", ".voucher", ".ag-list > *"].join(",");
const SEEN = "data-mo";

let io: IntersectionObserver | null = null;
let queue: Element[] = [];
let flushT = 0;

function flush() {
  flushT = 0;
  const els = queue;
  queue = [];
  if (!els.length) return;
  gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.07, clearProps: "transform,opacity,visibility" });
}

function watch(root: ParentNode) {
  const list = root instanceof Element && root.matches(REVEAL) ? [root, ...root.querySelectorAll(REVEAL)] : [...root.querySelectorAll(REVEAL)];
  const fold = window.innerHeight * 0.94;
  for (const el of list) {
    if (el.hasAttribute(SEEN)) continue;
    el.setAttribute(SEEN, "");
    const r = el.getBoundingClientRect();
    // Đang nằm trong màn hình (hoặc bị ẩn) lúc xuất hiện: giữ nguyên, tránh nháy
    if (r.height === 0 || r.top < fold) continue;
    gsap.set(el, { autoAlpha: 0, y: 28 });
    io!.observe(el);
  }
}

/** Gọi một lần lúc khởi động: theo dõi các phần tử mới thêm vào trang và cho hiện dần khi cuộn tới */
export function startMotion(app: HTMLElement) {
  if (reduceMotion() || typeof IntersectionObserver === "undefined" || typeof MutationObserver === "undefined") return;
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io!.unobserve(e.target);
        queue.push(e.target);
      }
      if (queue.length && !flushT) flushT = window.setTimeout(flush, 16);
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.01 }
  );
  const mo = new MutationObserver((muts) => {
    for (const m of muts) m.addedNodes.forEach((n) => { if (n.nodeType === 1) watch(n as Element); });
  });
  mo.observe(app, { childList: true, subtree: true });
  watch(app);
}

/** Phần đầu trang chủ trượt vào ở lần mở đầu tiên của phiên */
let introDone = false;
export function heroIntro(hero: HTMLElement | null) {
  if (!hero || introDone || reduceMotion()) return;
  introDone = true;
  const kids = [...hero.children].filter((c) => (c as HTMLElement).offsetParent !== null).slice(0, 7);
  gsap.from(kids, { autoAlpha: 0, y: 18, duration: 0.55, ease: "power2.out", stagger: 0.06, clearProps: "transform,opacity,visibility" });
}

/** Chạy số từ 0 tới giá trị khi phần tử lần đầu lọt vào màn hình */
export function countUp(el: HTMLElement | null, to: number) {
  if (!el) return;
  const show = (v: number) => { el.textContent = Math.round(v).toLocaleString("vi-VN"); };
  if (reduceMotion() || !(to > 0) || typeof IntersectionObserver === "undefined") return show(to);
  show(0);
  const o = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return;
    o.disconnect();
    const s = { v: 0 };
    gsap.to(s, { v: to, duration: Math.min(1.6, 0.6 + to / 60), ease: "power2.out", onUpdate: () => show(s.v) });
  });
  o.observe(el);
}

/* ---------- pháo giấy (tsParticles) ---------- */
type Confetti = (o: Record<string, unknown>) => Promise<unknown>;
let confettiP: Promise<Confetti> | null = null;
export function loadConfetti(): Promise<Confetti> {
  if (!confettiP) confettiP = import("@tsparticles/confetti").then((m) => m.confetti as unknown as Confetti);
  confettiP.catch(() => { confettiP = null; });
  return confettiP;
}
const BRAND = ["#f15a25", "#1dae79", "#29bce7", "#fcb11b", "#ff9ec4"];
/** Bắn pháo giấy màu nhận diện; x, y là vị trí trên màn hình theo tỉ lệ 0..1 */
export function celebrate(x = 0.5, y = 0.7, big = false) {
  if (reduceMotion()) return;
  loadConfetti()
    .then((c) => c({ particleCount: big ? 120 : 60, spread: big ? 100 : 70, startVelocity: big ? 42 : 32, origin: { x, y }, colors: BRAND, scalar: 0.9, ticks: 160, zIndex: 9999, disableForReducedMotion: true }))
    .catch(() => undefined);
}
/** Vị trí giữa một phần tử trên màn hình, dùng làm điểm bắn pháo giấy */
export function originOf(el: Element | null | undefined): [number, number] {
  if (!el) return [0.5, 0.7];
  const r = el.getBoundingClientRect();
  return [(r.left + r.width / 2) / window.innerWidth, (r.top + r.height / 2) / window.innerHeight];
}
