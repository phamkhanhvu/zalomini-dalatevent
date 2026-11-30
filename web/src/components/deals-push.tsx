import React, { FC, useState } from "react";
import { useSnackbar } from "../ui";
import { dealsPushOn, pushAvailable, setDealsPush } from "../platform/push";
import { tr } from "../i18n";

/** Công tắc "Nhận thông báo ưu đãi": chỉ hiện trong app cài trên máy có phần nhận thông báo. Mặc định tắt. */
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
      r === "on" ? tr("Đã bật. DalatEvent sẽ báo khi có ưu đãi mới.", "On. DalatEvent will notify you about new offers.")
      : r === "off" ? tr("Đã tắt thông báo ưu đãi.", "Offer notifications are off.")
      : r === "denied" ? tr("Thông báo đang tắt trong Cài đặt của máy. Mở Cài đặt, chọn DalatEvent, bật Thông báo rồi thử lại.", "Notifications are off in your device Settings. Open Settings, choose DalatEvent, allow Notifications, then try again.")
      : tr("Chưa bật được thông báo, hãy thử lại sau.", "Couldn't turn notifications on, please try again later.");
    openSnackbar({ text, duration: r === "denied" ? 5000 : 2600 });
  };
  return (
    <div className="push-row">
      <span className="push-text">
        <b>🔔 {tr("Nhận thông báo ưu đãi", "Offer notifications")}</b>
        <i>{tr("Bật để DalatEvent gửi thông báo khi có ưu đãi mới từ đối tác. Bạn tắt được bất cứ lúc nào ngay tại đây.", "Turn on to get a notification from DalatEvent when a partner posts a new offer. You can turn it off here at any time.")}</i>
      </span>
      <button type="button" role="switch" aria-checked={on} aria-label={tr("Nhận thông báo ưu đãi", "Offer notifications")} className={"switch" + (on ? " on" : "")} disabled={busy} onClick={flip}><i /></button>
    </div>
  );
};
