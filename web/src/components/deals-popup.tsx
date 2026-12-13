import React, { FC, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import { Deal, popupDeals } from "../utils/deals";
import { fetchPublicDeals } from "../platform/deals";
import { dealsPushOn, pushAvailable, pushCanAsk, setDealsPush } from "../platform/push";
import { storage } from "../utils/device";
import { track } from "../platform/stats";
import { tr } from "../i18n";
import { afterConsent } from "../platform/consent";

/** Hộp nào của DealsPopup đã hiện trong lần mở này, để hộp sự kiện (event-popup.tsx) không chồng lên:
 *  "wait" còn đang kiểm tra, "shown" đã hiện hộp mời thông báo hoặc hộp ưu đãi, "none" xong mà không hiện gì. */
export type DealsPopupPhase = "wait" | "shown" | "none";
let phase: DealsPopupPhase = "wait";
let openNow = false;
const PHASE_EVENT = "de-deals-popup";
const setPhase = (p: DealsPopupPhase, isOpen: boolean) => {
  phase = p;
  openNow = isOpen;
  window.dispatchEvent(new Event(PHASE_EVENT));
};
export const dealsPopupPhase = (): DealsPopupPhase => phase;
/** Có hộp của DealsPopup đang mở trên màn hình không */
export const dealsPopupOpen = (): boolean => openNow;
export function onDealsPopupPhase(fn: () => void): () => void {
  window.addEventListener(PHASE_EVENT, fn);
  return () => window.removeEventListener(PHASE_EVENT, fn);
}

/** Nhớ trên máy những ưu đãi đã báo bằng hộp này (không gửi đi đâu) */
const KEY = "dalatevent.deals.popup.v1";
const readShown = (): string[] => {
  try {
    const v = JSON.parse(storage.get(KEY) || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};
const SKIP = ["/uu-dai", "/quan-tri", "/nhung", "/doi-tac"];
/** "done": không mời nữa (đã đồng ý, hoặc máy không cho hỏi). Bản cũ ghi "1" sau lần mời đầu. */
const ASKED = "dalatevent.push.asked";
/** Số lần bấm "Để sau" và lúc bấm lần cuối: mời lại sau REASK_DAYS ngày, tối đa MAX_ASKS lần mời */
const LATER = "dalatevent.push.later";
const REASK_DAYS = 3;
const MAX_ASKS = 3;
const DAY = 24 * 60 * 60 * 1000;
const readLater = (): { n: number; t: number } => {
  try {
    const v = JSON.parse(storage.get(LATER) || "null");
    if (v && typeof v.n === "number" && typeof v.t === "number") return v;
  } catch {
    /* bỏ qua */
  }
  // Máy đã được mời ở bản cũ (chỉ mời một lần) mà chưa bật: coi như đã bấm "Để sau" từ lâu, mời lại ngay
  return storage.get(ASKED) === "1" ? { n: 1, t: 0 } : { n: 0, t: 0 };
};
/** Lần mở app này có nên mời bật thông báo không */
const dueToAsk = (now: number): boolean => {
  if (storage.get(ASKED) === "done") return false;
  const l = readLater();
  if (l.n >= MAX_ASKS) return false;
  return l.n === 0 || now - l.t >= REASK_DAYS * DAY;
};

/** Mở app hoặc web mà có ưu đãi đang áp dụng chưa báo: hiện hộp báo một lần cho mỗi ưu đãi, kèm nút bật thông báo (trong app). */
export const DealsPopup: FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [pushMsg, setPushMsg] = useState("");
  const [ask, setAsk] = useState(false);
  const [askDone, setAskDone] = useState(false);
  // Mở app: mời bật thông báo (lần đầu, rồi mời lại sau vài ngày nếu bấm "Để sau"). Đồng ý thì iPhone/Android mới hỏi quyền (Apple 4.5.4: người dùng tự đồng ý).
  useEffect(() => {
    if (!pushAvailable() || dealsPushOn() || !dueToAsk(Date.now()) || SKIP.includes(pathname)) {
      setAskDone(true);
      return;
    }
    let live = true;
    pushCanAsk().then((can) => {
      if (!live) return;
      if (can) {
        setAsk(true);
        setPhase("shown", true);
      }
      else {
        storage.set(ASKED, "done");
        setAskDone(true);
      }
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /** agreed: đã bấm Đồng ý (không mời nữa); không thì ghi một lần "Để sau" để mời lại sau vài ngày */
  const finishAsk = (agreed: boolean) => {
    if (agreed) storage.set(ASKED, "done");
    else storage.set(LATER, JSON.stringify({ n: readLater().n + 1, t: Date.now() }));
    setAsk(false);
    setAskDone(true);
    setPhase("shown", false);
  };
  useEffect(() => {
    if (!askDone) return;
    const nothing = () => {
      if (phase === "wait") setPhase("none", false);
    };
    if (SKIP.includes(pathname)) {
      nothing();
      return;
    }
    let live = true;
    let t = 0;
    // Trên web: chờ khách chọn xong trong hộp cookie rồi mới báo ưu đãi, để hai hộp không chồng nhau
    const cancel = afterConsent(() => {
      t = window.setTimeout(() => {
        fetchPublicDeals()
          .then((l) => {
            if (!live) return;
            const list = popupDeals(l, readShown(), Date.now());
            if (!list.length) return nothing();
            storage.set(KEY, JSON.stringify([...readShown(), ...list.map((d) => d.id)].slice(-200)));
            setDeals(list);
            setPhase("shown", true);
            track("deal_popup", list[0].id);
          })
          .catch(() => {
            if (live) nothing();
          });
      }, 1200);
    });
    return () => {
      live = false;
      cancel();
      window.clearTimeout(t);
    };
    // Chỉ kiểm tra một lần khi mở
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askDone]);
  if (ask)
    return createPortal(
      <div className="deal-pop" role="dialog" aria-modal="true" aria-labelledby="push-ask-t">
        <div className="deal-pop-card">
          <span className="deal-pop-bell" aria-hidden="true">🔔</span>
          <h2 id="push-ask-t">{tr("Nhận thông báo từ DalatEvent?", "Get DalatEvent notifications?")}</h2>
          <p className="deal-pop-sum">{tr("Báo cho bạn khi có sự kiện, show diễn, ưu đãi mới và thông tin lễ hội như phân luồng giao thông, đổi lịch. Tắt được bất cứ lúc nào trong trang Ưu đãi hoặc Lịch trình.", "We\u2019ll tell you about new events, shows, offers and festival news such as road closures and schedule changes. Turn it off any time on the Offers or My plan page.")}</p>
          <button type="button" className="btn btn-ink btn-wide" onClick={async () => { const r = await setDealsPush(true); track("push_ask", r); finishAsk(true); }}>{tr("Đồng ý", "Yes, notify me")}</button>
          <button type="button" className="deal-pop-later" onClick={() => { track("push_ask", "later"); finishAsk(false); }}>{tr("Để sau", "Not now")}</button>
        </div>
      </div>,
      document.body,
    );
  if (!deals.length) return null;
  const d = deals[0];
  const close = () => {
    setDeals([]);
    setPhase("shown", false);
  };
  const open = () => {
    close();
    navigate("/uu-dai?d=" + d.id);
  };
  const askPush = pushAvailable() && !dealsPushOn();
  const turnOn = async () => {
    const r = await setDealsPush(true);
    setPushMsg(
      r === "on" ? tr("Đã bật thông báo.", "Notifications are on.")
      : r === "denied" ? tr("Thông báo đang tắt trong Cài đặt của máy: mở Cài đặt › DalatEvent › Thông báo.", "Notifications are off in Settings › DalatEvent › Notifications.")
      : tr("Chưa bật được, thử lại sau trong trang Ưu đãi.", "Couldn't turn on, try again later on the Offers page."),
    );
  };
  return createPortal(
    <div className="deal-pop" role="dialog" aria-modal="true" aria-labelledby="deal-pop-t" onClick={close}>
      <div className="deal-pop-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="deal-pop-x" aria-label={tr("Đóng", "Close")} onClick={close}>×</button>
        <span className="deal-pop-tag">🎁 {tr("Ưu đãi mới", "New offer")}</span>
        <h2 id="deal-pop-t">{d.title}</h2>
        <p className="deal-pop-partner">{d.partner}</p>
        {d.summary && <p className="deal-pop-sum">{d.summary}</p>}
        {d.code && <p className="deal-pop-code">{tr("Mã", "Code")}: <b>{d.code}</b></p>}
        {deals.length > 1 && <p className="deal-pop-more">{tr(`và ${deals.length - 1} ưu đãi khác đang chờ bạn`, deals.length > 2 ? `and ${deals.length - 1} more offers` : "and 1 more offer")}</p>}
        <button type="button" className="btn btn-ink btn-wide" onClick={open}>{tr("Xem ưu đãi", "See offer")}</button>
        {askPush && !pushMsg && <button type="button" className="btn btn-wide deal-pop-push" onClick={turnOn}>🔔 {tr("Bật thông báo DalatEvent", "Turn on notifications")}</button>}
        {pushMsg && <p className="deal-pop-msg" role="status">{pushMsg}</p>}
        <button type="button" className="deal-pop-later" onClick={close}>{tr("Để sau", "Later")}</button>
      </div>
    </div>,
    document.body,
  );
};
