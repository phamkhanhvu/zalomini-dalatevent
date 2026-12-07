import React, { FC, useEffect, useRef } from "react";
import { countUp } from "../utils/motion";

/** Số chạy từ 0 lên khi lần đầu thấy trên màn hình */
export const CountNum: FC<{ n: number }> = ({ n }) => {
  const r = useRef<HTMLSpanElement>(null);
  useEffect(() => countUp(r.current, n), [n]);
  return <span ref={r}>{n}</span>;
};

/** Như CountNum nhưng cho một câu có số, ví dụ "Còn 12 ngày": chỉ phần số chạy */
export const CountText: FC<{ text: string }> = ({ text }) => {
  const m = /\d+/.exec(text);
  if (!m) return <>{text}</>;
  return <>{text.slice(0, m.index)}<CountNum n={Number(m[0])} />{text.slice(m.index + m[0].length)}</>;
};
