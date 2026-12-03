import React, { FC, useState } from "react";
import { useSnackbar } from "../ui";
import { dealsPushOn, pushAvailable, setDealsPush } from "../platform/push";
import { tr } from "../i18n";

/** Công tắc "Nhận thông báo DalatEvent" (sự kiện, show, ưu đãi, tin lễ hội): chỉ hiện trong app cài trên máy có phần nhận thông báo. Mặc định tắt. */
export const DealsPushToggle: FC = () => {
  const { openSnackbar } = useSnackbar();
  const [on, setOn] = useState(dealsPushOn());
  const [busy, setBusy] = useState(false);
  if (!pushAvailable()) return null;
  const flip = async () => {
    setBusy(true);
    const r = await setDealsPush(!on);
    setBusy(false);
    setOn(r === "on");
    const text =
      r === "on" ? tr("Đã bật. DalatEvent sẽ báo khi có sự kiện, show hay ưu đãi mới.", "On. DalatEvent will notify you about new events, shows and offers.")
      : r === "off" ? tr("Đã tắt thông báo.", "Notifications are off.")
      : r === "denied" ? tr("Thông báo đang tắt trong Cài đặt của máy. Mở Cài đặt, chọn DalatEvent, bật Thông báo rồi thử lại.", "Notifications are off in your device Settings. Open Settings, choose DalatEvent, allow Notifications, then try again.")
      : tr("Chưa bật được thông báo, hãy thử lại sau.", "Couldn't turn notifications on, please try again later.");
    openSnackbar({ text, duration: r === "denied" ? 5000 : 2600 });
  };
  return (
    <div className="push-row">
      <span className="push-text">
        <b>🔔 {tr("Nhận thông báo DalatEvent", "DalatEvent notifications")}</b>
        <i>{tr("Bật để nhận tin sự kiện, show diễn, ưu đãi mới và thông tin lễ hội (giao thông, thay đổi lịch). Tắt được bất cứ lúc nào ngay tại đây.", "Turn on for new events, shows, offers and festival news (traffic, schedule changes). You can turn it off here at any time.")}</i>
      </span>
      <button type="button" role="switch" aria-checked={on} aria-label={tr("Nhận thông báo DalatEvent", "DalatEvent notifications")} className={"switch" + (on ? " on" : "")} disabled={busy} onClick={flip}><i /></button>
    </div>
  );
};
