import React from "react";

type P = { size?: number; filled?: boolean };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export const IconHome = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" /></svg>
);
export const IconCalendar = ({ size = 24 }: P) => (
  <svg {...base(size)}><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
);
export const IconPin = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
);
export const IconBookmark = ({ size = 24, filled }: P) => (
  <svg {...base(size)} fill={filled ? "currentColor" : "none"}><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z" /></svg>
);
export const IconShare = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" /></svg>
);
export const IconArrow = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const IconRoute = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="m3 11 18-8-8 18-2-8-8-2Z" /></svg>
);
export const IconPhone = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.9.6 2.8.7a2 2 0 0 1 1.7 2Z" /></svg>
);
export const IconGlobe = ({ size = 24 }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
);
export const IconHeart = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M12 21s-7-4.4-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.6-9.5 9-9.5 9Z" /></svg>
);
export const IconMusic = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
);
export const IconSearch = ({ size = 24 }: P) => (
  <svg {...base(size)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
export const IconCompass = ({ size = 24 }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5Z" /></svg>
);
export const IconCamera = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" /><circle cx="12" cy="13.5" r="3.5" /></svg>
);
export const IconImage = ({ size = 24 }: P) => (
  <svg {...base(size)}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="m21 16-5-5-9 9" /></svg>
);
export const IconGamepad = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M7 7h10a5 5 0 0 1 4.6 7l-1.1 2.6a2.5 2.5 0 0 1-4.1.7L14 15h-4l-2.4 2.3a2.5 2.5 0 0 1-4.1-.7L2.4 14A5 5 0 0 1 7 7Z" /><path d="M8 10v3M6.5 11.5h3M15.5 11h.01M17.5 12.5h.01" /></svg>
);
export const IconMegaphone = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M3 10v4a1 1 0 0 0 1 1h3l6 4V5L7 9H4a1 1 0 0 0-1 1Z" /><path d="M17 8.5a5 5 0 0 1 0 7M7 15l1.5 5h3" /></svg>
);
export const IconCloud = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9.5a4.3 4.3 0 0 1-.5 8.5Z" /></svg>
);
export const IconCoffee = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z" /><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3" /></svg>
);
export const IconBowl = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M3 11h18a9 9 0 0 1-18 0Z" /><path d="M9 3c-1 1.5 1 2.5 0 4M14 3c-1 1.5 1 2.5 0 4" /></svg>
);
export const IconUtensils = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M6 3v8M4 3v5a2 2 0 0 0 4 0V3M6 11v10M17 21V3c-2 1.5-3 4-3 7v3h3" /></svg>
);
export const IconDroplet = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" /></svg>
);
export const IconBerry = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M12 7c4 0 7 2 7 5.5S15.5 21 12 21s-7-5-7-8.5S8 7 12 7Z" /><path d="M9 4l3 3 3-3M12 7V3" /><path d="M10 12h.01M14 12h.01M12 15.5h.01" /></svg>
);
export const IconBlossom = ({ size = 24 }: P) => (
  <svg {...base(size)}><path d="M12 9.5c-1.2-2.6-.9-5 0-6.5.9 1.5 1.2 3.9 0 6.5Z" /><path d="M14.4 11.2c2.6-1.2 5-.9 6.5 0-1.5.9-3.9 1.2-6.5 0Z" transform="rotate(-18 12 12)" /><path d="M13.5 14.2c1.6 2.3 1.9 4.7 1.2 6.4-1.2-1.3-1.9-3.6-1.2-6.4Z" /><path d="M10.5 14.2c-1.6 2.3-1.9 4.7-1.2 6.4 1.2-1.3 1.9-3.6 1.2-6.4Z" /><path d="M9.6 11.2c-2.6-1.2-5-.9-6.5 0 1.5.9 3.9 1.2 6.5 0Z" transform="rotate(18 12 12)" /><circle cx="12" cy="12" r="1.6" /></svg>
);
