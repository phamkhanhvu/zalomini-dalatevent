// Lucian UX/UI Prompt #027 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#027
import React, { FC, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import "../css/ux/tokens.css";
import "../css/ux/u027.css";
import { onDataChange } from "../data/store";
import { loadToplist, TopDoc } from "../data/toplist";
import { fetchPublicDeals } from "../platform/deals";
import { Deal, visibleDeals } from "../utils/deals";
import { highlight, pushRecent, readRecent, SiteHit, siteHits } from "../utils/site-search";
import { HINTS, places, topPlaces, whenShort } from "../utils/site-sources";
import { openUrl } from "../utils/device";
import { agendaFor } from "./agenda";
import { IconCalendar, IconPin, IconSearch } from "./icons";
import { tr } from "../i18n";

const store = (): Storage | null => {
  try {
    return window.localStorage;
  } catch (e) {
    return null;
  }
};

const KIND = {
  event: { c: "var(--ux-accent-soft)", label: () => tr("Sự kiện", "Event") },
  deal: { c: "color-mix(in srgb, var(--ux-mint) 22%, transparent)", label: () => tr("Ưu đãi", "Deal") },
  place: { c: "var(--ux-surface-3)", label: () => tr("Địa điểm", "Place") },
};

const Hl: FC<{ text: string; q: string }> = ({ text, q }) => (
  <React.Fragment>{highlight(text, q).map((s, i) => (s.hit ? <mark key={i}>{s.t}</mark> : <React.Fragment key={i}>{s.t}</React.Fragment>))}</React.Fragment>
);

const KindIcon: FC<{ kind: SiteHit["kind"] }> = ({ kind }) =>
  kind === "event" ? <IconCalendar size={18} /> : kind === "place" ? <IconPin size={18} /> : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9a2 2 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a2 2 0 0 0 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z" /><path d="M13 5v2M13 11v2M13 17v2" />
    </svg>
  );

/** Ô tìm mở rộng ở thanh trên: tìm sự kiện, địa điểm Top list và ưu đãi thật; nhớ câu tìm gần đây trong trình duyệt */
export const TopSearch: FC = () => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(-1);
  const [recent, setRecent] = useState<string[]>(() => readRecent(store()));
  const [top, setTop] = useState<TopDoc | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [tick, setTick] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const goBtn = useRef<HTMLButtonElement>(null);
  const loaded = useRef(false);
  useEffect(() => onDataChange(() => setTick((n) => n + 1)), []);

  // Tải Top list và ưu đãi lần đầu mở ô tìm
  useEffect(() => {
    if (!open || loaded.current) return;
    loaded.current = true;
    loadToplist().then(setTop).catch(() => {});
    fetchPublicDeals().then(setDeals).catch(() => {});
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => input.current?.focus(), 120);
    const away = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("pointerdown", away);
    };
  }, [open]);

  const now = Date.now();
  const minute = Math.floor(now / 60000);
  const res = useMemo(() => {
    const live = visibleDeals(deals, now).map((d) => ({ id: d.id, title: d.title, partner: d.partner, summary: d.summary }));
    return siteHits(q, now, (a, b) => agendaFor(a, b, now), [...places(), ...topPlaces(top)], live, whenShort, 6);
  }, [q, top, deals, tick, minute]);
  const typing = q.trim().length >= 2;
  const hints = HINTS();
  const optCount = typing ? res.hits.length : hints.length;
  useEffect(() => setSel(-1), [q]);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) goBtn.current?.focus();
  };
  const pick = (h: SiteHit) => {
    setRecent(pushRecent(store(), q));
    setOpen(false);
    setQ("");
    if (h.url && !h.to) openUrl(h.url);
    else if (h.to) navigate(h.to);
  };
  const choose = (i: number) => {
    if (typing) {
      const h = res.hits[i];
      if (h) pick(h);
    } else if (hints[i]) setQ(hints[i]);
  };
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Escape") {
      e.preventDefault();
      close(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!optCount) return;
      const d = e.key === "ArrowDown" ? 1 : -1;
      setSel((s) => (s < 0 ? (d > 0 ? 0 : optCount - 1) : (s + d + optCount) % optCount));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (sel >= 0) choose(sel);
      else if (typing && res.hits.length) pick(res.hits[0]);
    }
  };

  const optId = (i: number) => "u027-opt-" + i;
  const listId = "u027-list";
  return (
    <div className={"u027 top-search" + (open ? " open" : "")} ref={root}>
      <div className="u027-field" role="search">
        <button
          type="button"
          className="u027-go"
          ref={goBtn}
          aria-label={tr("Tìm kiếm", "Search")}
          aria-expanded={open}
          onClick={() => (open ? input.current?.focus() : setOpen(true))}
        >
          <IconSearch size={20} />
        </button>
        <input
          ref={input}
          className="u027-in"
          type="text"
          role="combobox"
          aria-controls={listId}
          aria-expanded={open}
          aria-autocomplete="list"
          aria-activedescendant={open && sel >= 0 ? optId(sel) : undefined}
          aria-label={tr("Tìm sự kiện, địa điểm, ưu đãi", "Search events, places, deals")}
          placeholder={tr("Sự kiện, địa điểm, ưu đãi…", "Events, places, deals…")}
          value={q}
          tabIndex={open ? 0 : -1}
          autoComplete="off"
          enterKeyHint="search"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKey}
        />
        <button type="button" className="u027-x" tabIndex={open ? 0 : -1} aria-label={tr("Đóng tìm kiếm", "Close search")} onClick={() => (q ? (setQ(""), input.current?.focus()) : close(true))}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>

      <div className="u027-pop" aria-hidden={!open}>
        {!typing && recent.length > 0 && (
          <div className="u027-sec-wrap">
            <p className="u027-sec">
              {tr("Tìm gần đây", "Recent searches")}
              <button type="button" className="u027-clear" tabIndex={open ? 0 : -1} onClick={() => { try { store()?.removeItem("de-recent-search"); } catch (e) {} setRecent([]); input.current?.focus(); }}>{tr("Xóa", "Clear")}</button>
            </p>
            <div className="u027-recent">
              {recent.map((r) => (
                <button key={r} type="button" tabIndex={open ? 0 : -1} onClick={() => { setQ(r); input.current?.focus(); }}>{r}</button>
              ))}
            </div>
          </div>
        )}
        <p className="u027-sec">{typing ? tr("Kết quả", "Results") : tr("Gợi ý", "Suggestions")}</p>
        <ul className="u027-list" id={listId} role="listbox" aria-label={typing ? tr("Kết quả tìm kiếm", "Search results") : tr("Gợi ý tìm kiếm", "Search suggestions")}>
          {typing
            ? res.hits.map((h, i) => (
                <li
                  key={h.key}
                  id={optId(i)}
                  role="option"
                  aria-selected={sel === i}
                  className="u027-opt"
                  style={{ ["--c" as string]: KIND[h.kind].c, transitionDelay: open ? i * 40 + "ms" : "0ms" } as React.CSSProperties}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => pick(h)}
                  onMouseEnter={() => setSel(i)}
                >
                  <i aria-hidden="true"><KindIcon kind={h.kind} /></i>
                  <span>
                    <b><Hl text={h.title} q={q} /></b>
                    <small><em>{KIND[h.kind].label()}</em>{h.sub ? " · " : ""}<Hl text={h.sub} q={q} /></small>
                  </span>
                </li>
              ))
            : hints.map((h, i) => (
                <li
                  key={h}
                  id={optId(i)}
                  role="option"
                  aria-selected={sel === i}
                  className="u027-opt"
                  style={{ ["--c" as string]: "var(--ux-surface-3)", transitionDelay: open ? i * 40 + "ms" : "0ms" } as React.CSSProperties}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => { setQ(h); input.current?.focus(); }}
                  onMouseEnter={() => setSel(i)}
                >
                  <i aria-hidden="true"><IconSearch size={16} /></i>
                  <span><b>{h}</b></span>
                </li>
              ))}
        </ul>
        {typing && res.empty && (
          <p className="u027-empty" role="status">{tr("Không thấy kết quả cho “" + q.trim() + "”. Thử tên nghệ sĩ, quán, hoặc một ngày.", "No results for “" + q.trim() + "”. Try an artist, a place or a date.")}</p>
        )}
      </div>
    </div>
  );
};
