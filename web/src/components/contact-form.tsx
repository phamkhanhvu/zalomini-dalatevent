// Lucian UX/UI Prompt #428 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#428
import React, { FC, FormEvent, useEffect, useId, useRef, useState } from "react";
import "../css/ux/tokens.css";
import "../css/ux/u428.css";
import { CONTACT_EMAIL, mailto } from "../utils/contact";
import { tr } from "../i18n";

type Stage = "idle" | "busy" | "fold" | "fly" | "done";
type Field = "nm" | "ph" | "tx";

const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Thư liên hệ. Nút Gửi không tự gửi gì: nó soạn sẵn thư trong ứng dụng email của
 * người dùng (mailto tới CONTACT_EMAIL); người dùng tự bấm Gửi ở đó.
 */
export const ContactForm: FC<{ subject?: string }> = ({ subject }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [text, setText] = useState("");
  const [bad, setBad] = useState<Field[]>([]);
  const [err, setErr] = useState("");
  const [shake, setShake] = useState(0);
  const [stage, setStage] = useState<Stage>("idle");
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [href, setHref] = useState("");
  const cd = useRef<HTMLDivElement>(null);
  const nmRef = useRef<HTMLInputElement>(null);
  const phRef = useRef<HTMLInputElement>(null);
  const txRef = useRef<HTMLTextAreaElement>(null);
  const againRef = useRef<HTMLButtonElement>(null);
  const fmRef = useRef<HTMLFormElement>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { if (stage === "done") againRef.current?.focus({ preventScroll: true }); }, [stage]);

  // React 18 chưa có thuộc tính inert: gắn thẳng vào phần tử
  const folded = stage === "fold" || stage === "fly" || stage === "done";
  useEffect(() => { if (fmRef.current) (fmRef.current as HTMLFormElement & { inert: boolean }).inert = folded; }, [folded]);

  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, reduced() ? 0 : ms)); };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (stage !== "idle") return;
    const miss: Field[] = [];
    if (!name.trim()) miss.push("nm");
    if (phone.trim() && !/^\+?[\d\s.()-]{8,}$/.test(phone.trim())) miss.push("ph");
    if (text.trim().length < 2) miss.push("tx");
    setBad(miss);
    if (miss.length) {
      setErr(tr("Kiểm tra ô còn trống hoặc số điện thoại", "Check the empty fields and phone number"));
      setShake(0);
      requestAnimationFrame(() => requestAnimationFrame(() => setShake(1)));
      ({ nm: nmRef, ph: phRef, tx: txRef })[miss[0]].current?.focus({ preventScroll: true });
      return;
    }
    if (!CONTACT_EMAIL) {
      setErr(tr("Trang này chưa có địa chỉ email liên hệ.", "This site has no contact email set yet."));
      return;
    }
    setErr("");
    const body = [
      tr("Họ tên", "Name") + ": " + name.trim(),
      phone.trim() ? tr("Điện thoại / Zalo", "Phone / Zalo") + ": " + phone.trim() : "",
      "",
      text.trim(),
    ].filter((l, i) => i !== 1 || l).join("\n");
    const link = mailto((subject || tr("Liên hệ từ trang Đối tác DalatEvent", "Contact from the DalatEvent partner page")) + " – " + name.trim(), body);
    setHref(link);
    // Mở thư nháp ngay trong lúc người dùng vừa bấm (trình duyệt cho phép), hiệu ứng chạy phía sau
    try { window.location.href = link; } catch (er) { /* bỏ qua */ }
    setStage("busy");
    later(() => {
      const el = cd.current;
      if (el) setSize({ w: el.offsetWidth, h: el.offsetHeight });
      requestAnimationFrame(() => setStage("fold"));
    }, 450);
    later(() => setStage("fly"), 1900);
    later(() => setStage("done"), 2550);
  };

  const again = () => {
    timers.current.forEach(clearTimeout); timers.current = [];
    setStage("idle"); setSize(null); setBad([]); setErr("");
    setName(""); setPhone(""); setText(""); setHref("");
    requestAnimationFrame(() => nmRef.current?.focus({ preventScroll: true }));
  };

  const clear = (f: Field) => { if (bad.includes(f)) { const rest = bad.filter(x => x !== f); setBad(rest); if (!rest.length) setErr(""); } };

  const cls = "u428-cd" + (folded ? " is-fold" : "") + (stage === "fly" || stage === "done" ? " is-fly" : "") + (shake ? " is-bad" : "");
  const id = (f: Field) => uid + "-" + f;

  return (
    <div className={"u428" + (stage === "done" ? " is-sent" : "")}>
      <div
        ref={cd}
        className={cls}
        style={size ? { width: size.w, height: size.h } : undefined}
        onAnimationEnd={e => { if (e.animationName === "u428-shake") setShake(0); }}
      >
        <form ref={fmRef} className="u428-fm" noValidate onSubmit={submit} aria-hidden={folded || undefined}>
          <div className="u428-r2">
            <div className="u428-f">
              <label htmlFor={id("nm")}>{tr("Họ tên", "Name")}</label>
              <input ref={nmRef} id={id("nm")} className="u428-in" type="text" autoComplete="name" placeholder={tr("Nguyễn An", "Jane Doe")} required
                value={name} aria-invalid={bad.includes("nm") || undefined} onChange={e => { setName(e.target.value); clear("nm"); }} />
            </div>
            <div className="u428-f">
              <label htmlFor={id("ph")}>{tr("SĐT / Zalo", "Phone / Zalo")}</label>
              <input ref={phRef} id={id("ph")} className="u428-in" type="tel" inputMode="tel" autoComplete="tel" placeholder={tr("Không bắt buộc", "Optional")}
                value={phone} aria-invalid={bad.includes("ph") || undefined} onChange={e => { setPhone(e.target.value); clear("ph"); }} />
            </div>
          </div>
          <div className="u428-f">
            <label htmlFor={id("tx")}>{tr("Lời nhắn", "Message")}</label>
            <textarea ref={txRef} id={id("tx")} className="u428-in" placeholder={tr("Anh/chị cần DalatEvent hỗ trợ gì?", "How can DalatEvent help?")} required
              value={text} aria-invalid={bad.includes("tx") || undefined} onChange={e => { setText(e.target.value); clear("tx"); }} />
          </div>
          <button className="u428-go" type="submit" aria-busy={stage === "busy" || undefined} aria-label={stage === "busy" ? tr("Đang mở ứng dụng email…", "Opening your email app…") : undefined}>
            {tr("Soạn thư gửi DalatEvent", "Write to DalatEvent")}
          </button>
          <p className="u428-hint">{tr("Thư được soạn sẵn trong ứng dụng email của anh/chị, anh/chị bấm Gửi ở đó.", "We fill in a draft in your email app; you press Send there.")}</p>
          <p className="u428-er" role="alert">{err}</p>
        </form>
        <div className="u428-env" aria-hidden="true">
          <svg className="u428-bk" viewBox="0 0 132 90" preserveAspectRatio="none"><path d="M0 0 60 48 0 90z" fill="#F7E6C8" /><path d="M132 0 72 48 132 90z" fill="#F7E6C8" /><path d="M0 90 66 42 132 90z" fill="#FBEDD5" /><path d="M0 90 66 42 132 90" fill="none" stroke="#E2C595" strokeWidth="1" /></svg>
          <div className="u428-flap"><svg viewBox="0 0 132 56" preserveAspectRatio="none"><path d="M0 0 66 54 132 0z" fill="#F1D9AE" /><path d="M0 0 66 54 132 0" fill="none" stroke="#DDBB84" strokeWidth="1" /></svg></div>
          <svg className="u428-seal" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#E5484D" /><path d="M10 14.2c-2.7-1.7-4-3-4-4.5 0-1 .8-1.8 1.8-1.8.9 0 1.7.5 2.2 1.3.5-.8 1.3-1.3 2.2-1.3 1 0 1.8.8 1.8 1.8 0 1.5-1.3 2.8-4 4.5z" fill="#fff" /></svg>
        </div>
      </div>
      <div className="u428-ok" role="status" aria-hidden={stage !== "done" || undefined}>
        <svg className="u428-ck" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="m16.5 26.5 6.5 6.5 12.5-14" /></svg>
        <b>{tr("Đã soạn thư", "Draft ready")}</b>
        <p>
          {tr("Bấm Gửi trong ứng dụng email để thư đến DalatEvent. Không thấy thư? Gửi trực tiếp tới ", "Press Send in your email app to reach DalatEvent. No draft? Write directly to ")}
          <a href={"mailto:" + CONTACT_EMAIL} tabIndex={stage === "done" ? 0 : -1}>{CONTACT_EMAIL}</a>
        </p>
        <div className="u428-acts">
          {href && <a className="u428-again" href={href} tabIndex={stage === "done" ? 0 : -1}>{tr("Mở lại thư", "Open draft again")}</a>}
          <button ref={againRef} className="u428-again" type="button" tabIndex={stage === "done" ? 0 : -1} onClick={again}>{tr("Soạn thư khác", "Write another")}</button>
        </div>
      </div>
    </div>
  );
};
