/**
 * Thông báo trên website (chuông ở thanh đầu trang, số trên thanh điều hướng dưới).
 * Nguồn duy nhất là dữ liệu thật trang đã có: các ưu đãi Dalat Deals đã công bố (đọc công khai, cùng bộ lọc với trang Ưu đãi).
 * Thông báo chung của ban quản trị chỉ gửi qua Firebase Cloud Messaging tới app, không lưu ở chỗ nào website đọc được, nên không có ở đây.
 * "Chưa đọc" = ưu đãi đang mở hoặc sắp mở mà máy này chưa thấy ở trang Ưu đãi (cùng cách tính nhãn "Mới")
 * và chưa bấm vào trong danh sách thông báo. Đã đọc lưu trên máy (dlev.notif.read), không gửi đi đâu.
 */
import { useEffect, useState } from "react";
import { Deal, dealState } from "./deals";
import { fetchPublicDeals, newDealIds, onDealsSeen } from "../platform/deals";

export interface NotifItem {
  id: string;
  dealId: string;
  partner: string;
  title: string;
  state: "active" | "upcoming";
  startAt: number;
  endAt: number;
  /** Trang mở khi bấm (giống thông báo đẩy về một ưu đãi) */
  route: string;
}

/** Ưu đãi thành dòng thông báo: chỉ cái đang mở hoặc sắp mở, mới bắt đầu lên trước, tối đa 20 */
export function notifItems(list: Deal[], now: number): NotifItem[] {
  const out: NotifItem[] = [];
  for (const d of list) {
    const st = dealState(d, now);
    if (st !== "active" && st !== "upcoming") continue;
    out.push({ id: "deal:" + d.id, dealId: d.id, partner: d.partner, title: d.title, state: st, startAt: d.startAt, endAt: d.endAt, route: "/uu-dai?d=" + d.id });
  }
  return out.sort((a, b) => b.startAt - a.startAt || a.id.localeCompare(b.id)).slice(0, 20);
}

/* ----- Kho dùng chung cho chuông và thanh dưới: tải một lần, nhiều chỗ cùng đọc ----- */
const READ_KEY = "dlev.notif.read";
const REFRESH_MS = 5 * 60 * 1000;

let deals: Deal[] | null = null;
let fresh = new Set<string>();
let loadedAt = 0;
let loading = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function readIds(): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(READ_KEY) || "[]");
    return new Set(Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}
let read = readIds();
function writeIds() {
  try {
    localStorage.setItem(READ_KEY, JSON.stringify([...read].slice(-200)));
  } catch {
    /* chế độ riêng tư hoặc hết chỗ: chỉ mất dấu đã đọc */
  }
}

function recompute() {
  fresh = new Set(deals ? newDealIds(deals) : []);
}

function load(force = false) {
  if (loading || (!force && deals && Date.now() - loadedAt < REFRESH_MS)) return;
  loading = true;
  fetchPublicDeals(force)
    .then((l) => {
      deals = l;
      loadedAt = Date.now();
      recompute();
    })
    .catch(() => {
      if (!deals) deals = [];
    })
    .finally(() => {
      loading = false;
      emit();
    });
}

let wired = false;
function wire() {
  if (wired || typeof window === "undefined") return;
  wired = true;
  // Khách vừa xem trang Ưu đãi: những ưu đãi đó không còn là mới
  onDealsSeen(() => {
    recompute();
    emit();
  });
  // Quay lại tab sau một lúc thì xem có ưu đãi mới không
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && Date.now() - loadedAt > REFRESH_MS) load(true);
  });
  // Đọc ở tab khác
  window.addEventListener("storage", (e) => {
    if (e.key === READ_KEY) {
      read = readIds();
      emit();
    }
  });
}

export function markNotifRead(id: string) {
  if (read.has(id)) return;
  read.add(id);
  writeIds();
  emit();
}

export interface Notifications {
  /** null khi đang tải lần đầu */
  items: NotifItem[] | null;
  unread: number;
  isUnread: (id: string) => boolean;
  markRead: (id: string) => void;
}

export function useNotifications(): Notifications {
  const [, bump] = useState(0);
  useEffect(() => {
    wire();
    const f = () => bump((n) => n + 1);
    subs.add(f);
    load();
    return () => {
      subs.delete(f);
    };
  }, []);
  const items = deals ? notifItems(deals, Date.now()) : null;
  const isUnread = (id: string) => {
    const it = items?.find((x) => x.id === id);
    return !!it && fresh.has(it.dealId) && !read.has(id);
  };
  const unread = items ? items.filter((x) => isUnread(x.id)).length : 0;
  return { items, unread, isUnread, markRead: markNotifRead };
}
