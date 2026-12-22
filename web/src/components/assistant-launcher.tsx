// Lucian UX/UI Prompt #215 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#215
import React, { FC, FormEvent, useEffect, useId, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import "../css/ux/tokens.css";
import "../css/ux/u215.css";
import { PROGRAMS } from "../data/festival";
import { getData } from "../data/store";
import { agendaFor } from "./agenda";
import { useProgramSheet } from "./use-program-sheet";
import { IconArrow, IconCalendar, IconCompass, IconGlobe } from "./icons";
import { AgendaItem, vnDate, vnDayMonth, vnTime } from "../utils/agenda";
import { parseAsk, recommend } from "../utils/assistant";
import { CONTACT_EMAIL, mailto } from "../utils/contact";
import { listPlaces } from "../utils/places";
import { openUrl } from "../utils/device";
import { reduceMotion } from "../utils/motion";
import { tr } from "../i18n";

/** Thẻ đi kèm câu trả lời: mở bảng chi tiết chương trình, trang gốc, một trang trong site hoặc thư */
type Act = { t: "program"; id: string } | { t: "url"; url: string } | { t: "route"; to: string } | { t: "mail"; href: string };
interface Card { title: string; sub: string; icon: "cal" | "plan" | "mail" | "page"; act: Act }
interface Msg { id: number; kind: "bt" | "me" | "sy"; text: string; cards?: Card[] }

type Chip = { label: string; q: string } | { label: string; human: true };
const CHIPS = (): Chip[] => [
  { label: tr("Tối nay có gì?", "What's on tonight?"), q: tr("Tối nay có gì ở Đà Lạt", "What's on tonight") },
  { label: tr("Ngày mai đi đâu?", "Where to go tomorrow?"), q: tr("Ngày mai đi đâu", "Where to go tomorrow") },
  { label: tr("Cuối tuần nghe nhạc", "Live music this weekend"), q: tr("Cuối tuần nghe nhạc", "This weekend live music") },
  { label: tr("Nói chuyện với người thật", "Talk to a person"), human: true },
];

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

function whenOf(it: AgendaItem): string {
  if (it.allDay) return vnDate(it.start) === vnDate(it.end) ? vnDayMonth(it.start) : vnDayMonth(it.start) + " – " + vnDayMonth(it.end);
  return vnDayMonth(it.start) + " · " + vnTime(it.start);
}

/** Câu trả lời thật: lọc lịch DalatEvent đã đối chiếu bằng đúng bộ phân tích của trang Trợ lý */
function answer(q: string): Omit<Msg, "id"> {
  const d = getData();
  const now = Date.now();
  const venues = listPlaces(d.events.venues, d.shows.stages);
  const ask = parseAsk(q, now, venues);
  const adv = recommend(ask, agendaFor(ask.from, ask.to, now), d.shows.stages, venues, d.events.events, null, now);
  const items = [...adv.fits, ...adv.unknown].map((p) => p.item).slice(0, 3);
  const cards: Card[] = items.map((it) => {
    const program = it.programId ? PROGRAMS.find((x) => x.id === it.programId) : undefined;
    const link = it.url || it.sourceUrl;
    const act: Act = program ? { t: "program", id: program.id } : link ? { t: "url", url: link } : { t: "route", to: "/chuong-trinh" };
    return { title: it.title, sub: whenOf(it) + (it.venue ? " · " + it.venue : ""), icon: "cal", act };
  });
  cards.push({ title: tr("Xếp lịch trình theo buổi", "Plan it by time of day"), sub: tr("Mở trang Trợ lý với câu hỏi này", "Open the assistant page with this question"), icon: "plan", act: { t: "route", to: "/tro-ly?q=" + encodeURIComponent(q) } });
  const label = ask.dateLabel;
  let text: string;
  if (!adv.matched) text = tr(`${label}: lịch DalatEvent chưa có mục nào hợp với câu hỏi này.`, `${label}: DalatEvent's schedule has nothing matching this yet.`);
  else if (adv.matched > items.length) text = tr(`${label}: có ${adv.matched} mục hợp trong lịch DalatEvent. ${items.length} mục đầu:`, `${label}: ${adv.matched} matching items in DalatEvent's schedule. First ${items.length}:`);
  else text = tr(`${label}: có ${adv.matched} mục hợp trong lịch DalatEvent:`, `${label}: ${adv.matched} matching item${adv.matched === 1 ? "" : "s"} in DalatEvent's schedule:`);
  if (adv.over.length) text += tr(` (bỏ qua ${adv.over.length} show vượt ngân sách)`, ` (skipped ${adv.over.length} shows over budget)`);
  return { kind: "bt", text, cards };
}

/** Không chuyển máy cho ai: chỉ đưa kênh liên hệ công khai mà site đã hiện */
function humanAnswer(): Omit<Msg, "id"> {
  const cards: Card[] = [];
  if (CONTACT_EMAIL) cards.push({ title: CONTACT_EMAIL, sub: tr("Gửi email cho đội ngũ DalatEvent", "Email the DalatEvent team"), icon: "mail", act: { t: "mail", href: mailto(tr("Liên hệ từ website DalatEvent", "Contact from the DalatEvent website")) } });
  cards.push({ title: tr("Mẫu liên hệ DalatEvent", "DalatEvent contact form"), sub: tr("Ở cuối trang Đối tác", "At the bottom of the Partner page"), icon: "page", act: { t: "route", to: "/doi-tac" } });
  return {
    kind: "bt",
    text: tr("Mình là trợ lý tự động, không chuyển máy cho người được. Bạn liên hệ trực tiếp đội ngũ DalatEvent qua:", "I'm an automated assistant and can't hand you over to a person. You can reach the DalatEvent team directly here:"),
    cards,
  };
}

const ChatIcon: FC<{ className?: string }> = ({ className }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
    <path d="M12 8.2l.9 1.9 1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9z" fill="currentColor" stroke="none" />
  </svg>
);
const MailIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
);

/**
 * Nút Trợ lý AI ở góc dưới bên phải: bấm thì khung trò chuyện mọc ra từ chính nút.
 * Câu hỏi nhanh chạy bộ lọc thật của trang Trợ lý trên lịch đã đối chiếu, kèm thẻ mở trang chi tiết.
 * Luôn nói rõ là trợ lý tự động; "Nói chuyện với người thật" chỉ đưa kênh liên hệ công khai.
 */
export const AssistantLauncher: FC<{ tip?: boolean; onTip?: (forever: boolean) => void }> = ({ tip, onTip }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { sheet, openProgram } = useProgramSheet();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(false);
  const [used, setUsed] = useState<number[]>([]);
  const [text, setText] = useState("");
  const busy = useRef(false);
  const seq = useRef(0);
  const timers = useRef<number[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const wg = useRef<HTMLDivElement>(null);
  const ms = useRef<HTMLDivElement>(null);
  const ln = useRef<HTMLButtonElement>(null);
  const firstChip = useRef<HTMLButtonElement>(null);
  const chips = CHIPS();

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // React 18 chưa có thuộc tính inert: gắn thẳng vào phần tử để khung đóng không nhận Tab
  useEffect(() => {
    wg.current?.toggleAttribute("inert", !open);
  }, [open]);
  useEffect(() => {
    if (ms.current) ms.current.scrollTop = ms.current.scrollHeight;
  }, [msgs, typing]);
  // Đổi trang thì thu khung lại
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const later = (fn: () => void, ms_: number) => {
    timers.current.push(window.setTimeout(fn, ms_));
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) ln.current?.focus({ preventScroll: true });
  };
  const toggle = () => {
    if (open) return close(false);
    onTip?.(false);
    setOpen(true);
    later(() => (firstChip.current ?? wg.current?.querySelector<HTMLElement>(FOCUSABLE))?.focus({ preventScroll: true }), reduceMotion() ? 0 : 350);
  };

  const push = (m: Omit<Msg, "id">) => setMsgs((list) => [...list, { ...m, id: ++seq.current }]);
  const run = (mine: string, reply: () => Omit<Msg, "id">) => {
    if (busy.current) return;
    busy.current = true;
    push({ kind: "me", text: mine });
    const rm = reduceMotion();
    later(() => setTyping(true), rm ? 0 : 300);
    later(() => {
      setTyping(false);
      push(reply());
      busy.current = false;
    }, rm ? 0 : 1300);
  };
  const pick = (i: number) => {
    const c = chips[i];
    if (used.includes(i) || busy.current) return;
    setUsed((u) => [...u, i]);
    run(c.label, "human" in c ? humanAnswer : () => answer(c.q));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy.current) return;
    setText("");
    run(q, () => answer(q));
  };
  const act = (a: Act) => {
    if (a.t === "program") {
      const p = PROGRAMS.find((x) => x.id === a.id);
      close(false);
      if (p) openProgram(p);
    } else if (a.t === "url") openUrl(a.url);
    else if (a.t === "route") {
      close(false);
      navigate(a.to);
    }
  };

  // Esc đóng (trả tiêu điểm về nút); Tab chỉ đi vòng trong khung và nút mở
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
        return;
      }
      if (e.key !== "Tab" || !root.current) return;
      const list = [...root.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.closest("[inert]") && el.offsetParent !== null);
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      const cur = document.activeElement;
      const inside = !!cur && root.current.contains(cur);
      if (e.shiftKey && (cur === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (cur === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const cardIcon = (k: Card["icon"]) => (k === "cal" ? <IconCalendar size={16} /> : k === "plan" ? <IconCompass size={16} /> : k === "mail" ? <MailIcon /> : <IconGlobe size={16} />);
  const cardBody = (c: Card) => (
    <React.Fragment>
      <i aria-hidden="true">{cardIcon(c.icon)}</i>
      <span className="u215-at"><b>{c.title}</b><small>{c.sub}</small></span>
      <span className="u215-go" aria-hidden="true"><IconArrow size={14} /></span>
    </React.Fragment>
  );

  return (
    <React.Fragment>
      <div ref={root} className={"u215 u215-dock" + (open ? " is-open" : "")}>
        {tip && !open && (
          <div className="fab-tip u215-tip" role="status">
            <button type="button" className="fab-tip-body" onClick={toggle}>
              <b>{tr("Hôm nay đi đâu?", "Where to go today?")}</b>
              <span>{tr("Hỏi Trợ lý AI một câu, có ngay gợi ý từ lịch sự kiện", "Ask the AI assistant and get picks from the event schedule")}</span>
            </button>
            <button type="button" className="fab-tip-x" aria-label={tr("Ẩn gợi ý", "Hide tip")} onClick={() => onTip?.(true)}>×</button>
          </div>
        )}
        <div ref={wg} className="u215-wg" id={uid + "-wg"} role="dialog" aria-labelledby={uid + "-t"} aria-describedby={uid + "-d"} aria-hidden={!open}>
          <div className="u215-wh">
            <span className="u215-fs" aria-hidden="true"><ChatIcon /></span>
            <b id={uid + "-t"}>{tr("Trợ lý AI", "AI assistant")}<span> · {tr("Hôm nay đi đâu?", "Where to go today?")}</span></b>
            <small id={uid + "-d"}>{tr("Trả lời tự động từ lịch DalatEvent đã đối chiếu, không phải người thật", "Automatic answers from DalatEvent's checked schedule, not a person")}</small>
          </div>
          <div ref={ms} className="u215-ms" aria-live="polite">
            <div className="u215-b bt">{tr("Chào bạn! Chọn một câu bên dưới, hoặc gõ câu hỏi: khi nào, mấy người, thích gì.", "Hi! Pick a question below, or type your own: when, how many people, what you like.")}</div>
            {msgs.map((m) => (
              <div key={m.id} className={"u215-b " + m.kind}>
                {m.text}
                {m.cards?.map((c, i) =>
                  c.act.t === "mail" ? (
                    <a key={i} className="u215-ar" href={c.act.href}>{cardBody(c)}</a>
                  ) : (
                    <button key={i} type="button" className="u215-ar" onClick={() => act(c.act)}>{cardBody(c)}</button>
                  ),
                )}
              </div>
            ))}
            {typing && <div className="u215-ty" aria-hidden="true"><i /><i /><i /></div>}
          </div>
          <div className="u215-qs" role="group" aria-label={tr("Câu hỏi nhanh", "Quick questions")}>
            {chips.map((c, i) => (
              <button key={c.label} ref={i === 0 ? firstChip : undefined} type="button" className={"u215-qk" + ("human" in c ? " is-human" : "")} aria-disabled={used.includes(i) || undefined} onClick={() => pick(i)}>{c.label}</button>
            ))}
          </div>
          <form className="u215-ip" onSubmit={submit}>
            <input value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder={tr("Gõ câu hỏi, ví dụ: tối nay 2 người 500k", "Ask, e.g. tonight 2 people 500k")} aria-label={tr("Câu hỏi cho Trợ lý AI", "Question for the AI assistant")} enterKeyHint="send" />
            <button type="submit" className="u215-sd" aria-label={tr("Gửi câu hỏi", "Send question")} disabled={!text.trim()}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </form>
        </div>
        {!open && !tip && (
          <button type="button" className="u215-lb" onClick={toggle} tabIndex={-1} aria-hidden="true">
            {tr("Trợ lý AI giúp bạn", "AI assistant")}
          </button>
        )}
        <button
          ref={ln}
          type="button"
          className="u215-ln"
          aria-label={open ? tr("Đóng Trợ lý AI", "Close the AI assistant") : tr("Mở Trợ lý AI: hôm nay đi đâu?", "Open the AI assistant: where to go today?")}
          aria-expanded={open}
          aria-controls={uid + "-wg"}
          onClick={toggle}
        >
          <ChatIcon className="c" />
          <svg className="x" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        </button>
      </div>
      {sheet}
    </React.Fragment>
  );
};
