// Lucian UX/UI element #059 — MIT License, (c) 2026 Seokwoooo
import React, { FC, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FESTIVAL, Program } from "../data/festival";
import { getData } from "../data/store";
import { buildAgenda, vnDate, vnDayMonth, vnTime, vnWeekday } from "../utils/agenda";
import { PlanItem, toIcs, toPlanItem } from "../utils/itinerary";
import { googleCalendarUrl, parseRsvp, Rsvp, RSVP_KEY, setRsvp } from "../utils/rsvp";
import { IS_NATIVE, openUrl, storage } from "../utils/device";
import { reduceMotion } from "../utils/motion";
import { tr, wdLong } from "../i18n";
import "../css/ux/tokens.css";
import "../css/ux/u059.css";

const MON_EN = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const OPTS: { v: Rsvp; c: string; vi: string; en: string }[] = [
  { v: "yes", c: "var(--ux-mint)", vi: "Sẽ đi", en: "Going" },
  { v: "maybe", c: "var(--ux-warn)", vi: "Có thể", en: "Maybe" },
  { v: "no", c: "var(--ux-danger)", vi: "Không đi", en: "Can't go" },
];

/** Lựa chọn đi/không đi, giữ trên máy người dùng theo mã chương trình */
function useRsvp(id: string): [Rsvp | null, (v: Rsvp) => void] {
  const [val, setVal] = useState<Rsvp | null>(() => parseRsvp(storage.get(RSVP_KEY))[id] || null);
  useEffect(() => setVal(parseRsvp(storage.get(RSVP_KEY))[id] || null), [id]);
  const set = useCallback(
    (v: Rsvp) => {
      storage.set(RSVP_KEY, JSON.stringify(setRsvp(parseRsvp(storage.get(RSVP_KEY)), id, v)));
      setVal(v);
    },
    [id],
  );
  return [val, set];
}

/** Các buổi còn sắp diễn ra (hoặc đang diễn ra) của một chương trình, lấy từ dữ liệu sự kiện của site */
function upcomingSessions(p: Program, link: string, now: number): PlanItem[] {
  const ev = getData().events.events.find((e) => e.id === p.id);
  const list = ev ? buildAgenda([ev], [], 0, 8.64e15).map(toPlanItem) : [];
  if (!list.length) {
    const s = Date.parse(p.start), e = Date.parse(p.end);
    if (Number.isFinite(s) && Number.isFinite(e)) list.push({ id: "p:" + p.id + ":" + s, kind: "festival", title: p.title, label: FESTIVAL.name, venue: p.venue, start: s, end: e, allDay: vnTime(s) === "00:00" && (vnTime(e) === "00:00" || vnTime(e) === "23:59"), tentative: p.tentative, programId: p.id });
  }
  return list
    .filter((x) => x.end >= now)
    .sort((a, b) => a.start - b.start)
    .map((x) => ({ ...x, title: p.title, venue: x.venue || p.venue, url: link }));
}

function whenText(it: PlanItem): string {
  const wd = wdLong(vnWeekday(it.start));
  if (it.allDay) return vnDate(it.start) === vnDate(it.end) ? wd + tr(", cả ngày", ", all day") : vnDayMonth(it.start) + " – " + vnDayMonth(it.end);
  return wd + " " + vnTime(it.start) + (it.endEstimated ? "" : " – " + vnTime(it.end));
}

/**
 * Thẻ "Bạn có đi không?" ở bảng chi tiết chương trình. Chỉ ghi nhớ lựa chọn trên máy này (khóa dlev.rsvp),
 * không gửi đi đâu nên không có số người tham dự, ảnh người tham dự hay thanh chỗ trống. Chọn "Sẽ đi" mở nút thêm vào lịch
 * (tệp .ics và Google Lịch) tính từ giờ, địa điểm thật của chương trình. Việc lưu chương trình vẫn do nút ruy băng đảm nhận.
 */
export const RsvpCard: FC<{ program: Program; link: string; tag: string }> = ({ program: p, link, tag }) => {
  const [sel, pick] = useRsvp(p.id);
  const [added, setAdded] = useState(false);
  const now = Math.floor(Date.now() / 60000) * 60000;
  const sessions = useMemo(() => upcomingSessions(p, link, now), [p.id, link, now]);
  const root = useRef<HTMLDivElement>(null);
  const seg = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const idx = sel ? OPTS.findIndex((o) => o.v === sel) : -1;

  useEffect(() => setAdded(false), [p.id]);

  // Vị trí núm trượt theo nút đang chọn (đo lại khi đổi cỡ)
  useLayoutEffect(() => {
    const place = () => {
      const k = knob.current, o = idx >= 0 ? btns.current[idx] : null;
      if (!k) return;
      if (!o) {
        k.style.setProperty("--ko", "0");
        return;
      }
      k.style.setProperty("--x", o.offsetLeft + "px");
      k.style.setProperty("--w", o.offsetWidth + "px");
      k.style.setProperty("--kc", OPTS[idx].c);
      k.style.setProperty("--ko", "1");
    };
    place();
    if (typeof ResizeObserver === "undefined" || !seg.current) return;
    const ro = new ResizeObserver(place);
    ro.observe(seg.current);
    return () => ro.disconnect();
  }, [idx]);

  const burst = () => {
    const r = root.current, s = seg.current, b = btns.current[0];
    if (!r || !s || !b || reduceMotion() || typeof r.animate !== "function") return;
    const cx = b.offsetLeft + b.offsetWidth / 2 + s.offsetLeft, cy = s.offsetTop + 10;
    const C = ["#FFB547", "#FF6B8B", "#22C3A6", "#7B61FF", "#3D8BFF"];
    for (let i = 0; i < 16; i++) {
      const el = document.createElement("i");
      el.className = "u059-cf";
      el.setAttribute("aria-hidden", "true");
      el.style.background = C[i % C.length];
      r.appendChild(el);
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 70 + Math.random() * 70;
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v;
      const an = el.animate(
        [
          { transform: `translate(${cx}px,${cy}px) rotate(0)`, opacity: 1 },
          { transform: `translate(${cx + dx}px,${cy + dy}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.6 },
          { transform: `translate(${cx + dx * 1.2}px,${cy + dy + 60}px) rotate(${Math.random() * 720}deg)`, opacity: 0 },
        ],
        { duration: 900 + Math.random() * 300, easing: "cubic-bezier(.2,.7,.4,1)" },
      );
      an.onfinish = () => el.remove();
    }
  };

  const choose = (i: number, focus?: boolean) => {
    if (focus) btns.current[i]?.focus();
    if (i === idx) return;
    pick(OPTS[i].v);
    if (i === 0) burst();
  };

  const downloadIcs = () => {
    try {
      const blob = new Blob([toIcs(sessions, Date.now(), FESTIVAL.website)], { type: "text/calendar;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "dalatevent-" + p.id + ".ics";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      setAdded(true);
    } catch (e) {
      /* không tạo được tệp: giữ nguyên nút */
    }
  };

  const next = sessions[0];
  if (!next) return null; // đã kết thúc: không hỏi nữa
  const d = vnDate(next.start);
  const yes = idx === 0;
  const gUrl = googleCalendarUrl(next, link);
  const status = idx < 0 ? tr("Chỉ ghi nhớ trên máy này, không gửi cho ai.", "Only remembered on this device, not sent anywhere.") : yes ? tr("Bạn sẽ đi", "You're going") : idx === 1 ? tr("Bạn có thể đi", "You might go") : tr("Bạn không đi", "You're not going");

  return (
    <section className={"u059" + (yes ? " is-yes" : "")} ref={root} aria-label={tr("Bạn có đi không?", "Are you going?")}>
      <div className="u059-top">
        <div className="u059-date" aria-label={tr("Ngày ", "Date ") + vnDayMonth(next.start)}>
          <small>{tr("TH" + +d.slice(5, 7), MON_EN[+d.slice(5, 7) - 1])}</small>
          <b>{+d.slice(8, 10)}</b>
        </div>
        <span className="u059-tag">{tag}</span>
      </div>
      <div className="u059-body">
        <h3 className="u059-t">{tr("Bạn có đi không?", "Are you going?")}</h3>
        <div className="u059-m">
          <span>
            <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="M8 5v3l2 1.5" /></svg>
            {whenText(next)}
          </span>
          <span>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14s5-4.2 5-8A5 5 0 0 0 3 6c0 3.8 5 8 5 8z" /><circle cx="8" cy="6" r="1.8" /></svg>
            {next.venue}
          </span>
        </div>
        <div className="u059-ppl">
          <span className="u059-cnt" aria-live="polite">{status}</span>
          <span className="u059-cals">
            {!IS_NATIVE && (
              <button className={"u059-cal" + (added ? " added" : "")} type="button" tabIndex={yes ? 0 : -1} aria-hidden={!yes} onClick={downloadIcs}>
                <svg viewBox="0 0 16 16" aria-hidden="true">{added ? <path d="M3.5 8.5l3 3 6-7" /> : <path d="M8 3.5v9M3.5 8h9" />}</svg>
                {added ? tr("Đã tải tệp lịch", "Calendar file saved") : tr("Thêm vào lịch", "Add to calendar")}
              </button>
            )}
            <a
              className="u059-cal u059-cal-g"
              href={gUrl}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={yes ? 0 : -1}
              aria-hidden={!yes}
              onClick={(e) => {
                if (IS_NATIVE) {
                  e.preventDefault();
                  openUrl(gUrl);
                }
              }}
            >
              Google {tr("Lịch", "Calendar")}
            </a>
          </span>
        </div>
        {sessions.length > 1 && yes && (
          <p className="u059-desc">{tr(`Còn ${sessions.length} buổi. Google Lịch thêm buổi gần nhất${IS_NATIVE ? "" : ", tệp lịch có đủ các buổi"}.`, `${sessions.length} sessions left. Google Calendar adds the next one${IS_NATIVE ? "" : "; the calendar file has them all"}.`)}</p>
        )}
        {p.tentative && yes && <p className="u059-desc">{tr("Lịch dự kiến, có thể thay đổi. Kiểm tra lại trước khi đi.", "Tentative schedule, may change. Check again before you go.")}</p>}
        <div className="u059-seg" role="radiogroup" aria-label={tr("Bạn có đi không?", "Are you going?")} ref={seg}>
          <span className="u059-k" aria-hidden="true" ref={knob} />
          {OPTS.map((o, i) => (
            <button
              key={o.v}
              ref={(el) => (btns.current[i] = el)}
              type="button"
              role="radio"
              aria-checked={i === idx}
              tabIndex={i === (idx < 0 ? 0 : idx) ? 0 : -1}
              onClick={() => choose(i)}
              onKeyDown={(e) => {
                const dd = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                if (dd) {
                  e.preventDefault();
                  choose(((idx < 0 ? 0 : idx) + dd + 3) % 3, true);
                }
              }}
            >
              {tr(o.vi, o.en)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
