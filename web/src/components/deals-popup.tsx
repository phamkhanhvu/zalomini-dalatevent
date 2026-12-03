import React, { FC, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate } from "react-router";
import { Deal, popupDeals } from "../utils/deals";
import { fetchPublicDeals } from "../platform/deals";
import { dealsPushOn, pushAvailable, setDealsPush } from "../platform/push";
import { storage } from "../utils/device";
import { track } from "../platform/stats";
import { tr } from "../i18n";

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

/** Mở app hoặc web mà có ưu đãi đang áp dụng chưa báo: hiện hộp báo một lần cho mỗi ưu đãi, kèm nút bật thông báo (trong app). */
export const DealsPopup: FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [deals, setDeals] = useState<Deal[]>([]);
  const [pushMsg, setPushMsg] = useState("");
  useEffect(() => {
    if (SKIP.includes(pathname)) return;
    let live = true;
    const t = window.setTimeout(() => {
      fetchPublicDeals()
        .then((l) => {
          if (!live) return;
          const list = popupDeals(l, readShown(), Date.now());
          if (!list.length) return;
          storage.set(KEY, JSON.stringify([...readShown(), ...list.map((d) => d.id)].slice(-200)));
          setDeals(list);
          track("deal_popup", list[0].id);
        })
        .catch(() => undefined);
    }, 1200);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
    // Chỉ kiểm tra một lần khi mở
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!deals.length) return null;
  const d = deals[0];
  const close = () => setDeals([]);
  const open = () => {
    close();
    navigate("/uu-dai?d=" + d.id);
  };
  const askPush = pushAvailable() && !dealsPushOn();
  const turnOn = async () => {
    const r = await setDealsPush(true);
    setPushMsg(
      r === "on" ? tr("Đã bật thông báo ưu đãi.", "Offer notifications are on.")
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
        {askPush && !pushMsg && <button type="button" className="btn btn-wide deal-pop-push" onClick={turnOn}>🔔 {tr("Bật thông báo khi có ưu đãi mới", "Notify me about new offers")}</button>}
        {pushMsg && <p className="deal-pop-msg" role="status">{pushMsg}</p>}
        <button type="button" className="deal-pop-later" onClick={close}>{tr("Để sau", "Later")}</button>
      </div>
    </div>,
    document.body,
  );
};
