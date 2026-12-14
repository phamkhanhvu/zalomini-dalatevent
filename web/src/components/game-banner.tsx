import React, { FC } from "react";
import { track } from "../platform/stats";
import { AppLauncher } from "@capacitor/app-launcher";
import { IS_NATIVE } from "../utils/device";
import { tr } from "../i18n";
import { IconGamepad, IconMegaphone } from "./icons";

/** Game 3D chạy ở dalatevent.com/game (repo riêng), sửa game không cần làm bản app mới */
export const GAME_URL = "https://dalatevent.com/game/";

async function openGame() {
  track("game_open");
  if (IS_NATIVE) {
    try {
      // Trong app: mở game bằng Safari/trình duyệt của máy, game không chạy bên trong app
      await AppLauncher.openUrl({ url: GAME_URL });
      return;
    } catch (e) {
      /* rơi xuống cách mở thường */
    }
  }
  window.location.href = GAME_URL;
}

/** Thẻ trang chủ dẫn vào game "Khám phá sự kiện Đà Lạt" */
export const GameBanner: FC = () => (
  <button type="button" className="gmb" onClick={openGame} aria-label={tr("Chơi game Khám phá sự kiện Đà Lạt", "Play the Explore Da Lat events game")}>
    <span className="gmb-icon" aria-hidden="true"><IconGamepad size={28} /></span>
    <span className="gmb-text">
      <span className="gmb-kicker">{tr("Game 3D · Thử nghiệm", "3D game · Beta")}</span>
      <b>{tr("Khám phá sự kiện Đà Lạt", "Explore Da Lat events")}</b>
      <i>{tr("Dạo Quảng trường Lâm Viên và Chợ Đà Lạt, tìm thẻ câu hỏi, gặp người chơi khác", "Roam Lam Vien Square and Da Lat Market, find quiz cards, meet other players")}</i>
    </span>
    <span className="gmb-go">{IS_NATIVE ? tr("Mở web ↗", "Open web ↗") : tr("Chơi", "Play")}</span>
  </button>
);

/** Lời mời gửi sự kiện cho ban tổ chức, quán, điểm diễn */
export const SubmitEventCard: FC<{ onOpen: () => void }> = ({ onOpen }) => (
  <button type="button" className="sbe" onClick={onOpen}>
    <span className="sbe-ico" aria-hidden="true"><IconMegaphone size={22} /></span>
    <span className="sbe-text">
      <b>{tr("Bạn tổ chức sự kiện ở Đà Lạt?", "Hosting an event in Da Lat?")}</b>
      <i>{tr("Gửi cho DalatEvent, duyệt miễn phí", "Send it to DalatEvent, free review")}</i>
    </span>
    <span className="sbe-go" aria-hidden="true">→</span>
  </button>
);
