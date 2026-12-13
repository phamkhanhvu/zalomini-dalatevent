import React, { FC, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { storage } from "../utils/device";
import { AssistantLauncher } from "./assistant-launcher";

const HIDE_ON = ["/tro-ly", "/quan-tri", "/nhung-lich", "/quyen-rieng-tu"];
const TIP_KEY = "dlev.fabTip";

/**
 * Nút Trợ lý AI nổi ở góc dưới bên phải, đi theo mọi trang (mẫu Lucian #215, xem assistant-launcher.tsx).
 * Lần đầu (tối đa 3 lần mở app) kèm bong bóng giới thiệu; bấm × thì không hiện lại.
 */
export const AssistantFab: FC = () => {
  const { pathname } = useLocation();
  const [tip, setTip] = useState(false);

  useEffect(() => {
    const n = Number(storage.get(TIP_KEY) || "0");
    if (n >= 0 && n < 3) {
      storage.set(TIP_KEY, String(n + 1));
      const t = window.setTimeout(() => setTip(true), 1200);
      const h = window.setTimeout(() => setTip(false), 9000);
      return () => {
        window.clearTimeout(t);
        window.clearTimeout(h);
      };
    }
    return undefined;
  }, []);

  if (HIDE_ON.includes(pathname)) return null;
  return (
    <AssistantLauncher
      tip={tip}
      onTip={(forever) => {
        setTip(false);
        if (forever) storage.set(TIP_KEY, "-1");
      }}
    />
  );
};
