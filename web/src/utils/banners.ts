/**
 * Banner tự tạo (Satori, workflow "Banner chương trình") nằm ở nhánh "banners" của repo.
 * index.json liệt kê chương trình Festival và ưu đãi Dalat Deals, mỗi mục 3 khổ ảnh.
 */
export const BANNER_BASE = "https://raw.githubusercontent.com/phamkhanhvu/zalomini-dalatevent/banners/";
export const BANNER_ZIP = BANNER_BASE + "tat-ca-banner.zip";

export type BannerSize = "vuong" | "doc" | "ngang";
export interface BannerItem {
  id: string;
  type: "event" | "deal";
  title: string;
  when: string;
  files: Record<BannerSize, string>;
}

const SAFE_FILE = /^[a-z0-9-]+\.jpg$/;
/** Kiểm tra lại dữ liệu đọc về, bỏ mục sai dạng */
export function cleanBanners(raw: unknown): BannerItem[] {
  const items = (raw as { items?: unknown[] })?.items;
  if (!Array.isArray(items)) return [];
  const out: BannerItem[] = [];
  for (const x of items as Record<string, unknown>[]) {
    const f = (x?.files || {}) as Record<string, unknown>;
    if (typeof x?.id !== "string" || typeof x.title !== "string") continue;
    if (!(["vuong", "doc", "ngang"] as const).every((k) => typeof f[k] === "string" && SAFE_FILE.test(f[k] as string))) continue;
    out.push({ id: x.id, type: x.type === "deal" ? "deal" : "event", title: x.title.slice(0, 160), when: typeof x.when === "string" ? x.when.slice(0, 60) : "", files: f as Record<BannerSize, string> });
  }
  return out;
}

export const bannerUrl = (file: string) => BANNER_BASE + file;

let cache: Promise<BannerItem[]> | null = null;
export function fetchBanners(): Promise<BannerItem[]> {
  if (!cache) {
    cache = fetch(BANNER_BASE + "index.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .then(cleanBanners);
    cache.catch(() => (cache = null));
  }
  return cache;
}

/** Banner của một chương trình (id sự kiện) hoặc ưu đãi (id ưu đãi) */
export const findBanner = (list: BannerItem[], id: string, type: "event" | "deal" = "event") =>
  list.find((b) => b.type === type && b.id === (type === "deal" ? "uu-dai-" + id : id)) || null;
