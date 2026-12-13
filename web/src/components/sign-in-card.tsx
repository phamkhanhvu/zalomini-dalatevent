// Lucian UX/UI Prompt #062 + #066 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#062 · https://lucianlabs.dev/uxui-prompt/#066
import React, { FC, useEffect, useRef, useState } from "react";
import { useSnackbar } from "../ui";
import { CAN_APPLE, CAN_GOOGLE, getAccount, registerEmail, resetPassword, signInApple, signInEmail, signInGoogle } from "../platform/account";
import { tr } from "../i18n";
import "../css/ux/tokens.css";
import "../css/ux/u062.css";
import "../css/ux/u066.css";

type Acc = ReturnType<typeof getAccount>;
type Pick = "apple" | "google" | "email" | null;
type Phase = "idle" | "busy" | "ok" | "in";

const reduced = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** React 18 chưa biết thuộc tính inert: gắn dạng chuỗi rỗng để ô ẩn không nhận bấm hay Tab */
const inert = (on: boolean) => (on ? ({ inert: "" } as Record<string, string>) : {});
const whoOf = (acc: Acc) => acc.name || acc.email || tr("tài khoản của bạn", "your account");

const AppleIcon = () => (
  <svg viewBox="0 0 17 20" width="17" height="20" aria-hidden="true"><path fill="currentColor" d="M14.1 10.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9-.1 0-2.7-1-2.7-4.1zM11.6 3c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z" /></svg>
);
const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);
/** Vòng xoay rồi dấu kiểm, dùng chung cho nút nhà cung cấp và nút email */
const State: FC<{ cls: string }> = ({ cls }) => (
  <span className={cls} aria-hidden="true">
    <i />
    <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
  </span>
);

/**
 * Khung đăng nhập/đăng ký của trang chính, theo mẫu #062 (phản hồi của thẻ đăng nhập) và #066 (nút đăng nhập mạng xã hội).
 * Chỉ đổi phần hiển thị: vẫn gọi đúng các hàm đăng nhập Firebase trong platform/account.ts,
 * chỉ hiện Apple/Google khi máy dùng được, lỗi là lỗi thật Firebase trả về, màn chào dùng tên thật của tài khoản.
 */
export const SignInCard: FC<{
  acc: Acc;
  /** Gọi khi bắt đầu một lần đăng nhập, để bảng tài khoản giữ khung này cho tới màn chào */
  onStart: () => void;
  /** Gọi khi lần đăng nhập không thành */
  onFail: () => void;
  /** Bấm Xong ở màn chào */
  onDone: () => void;
  /** Mở trang chính sách/điều khoản */
  onPage: (path: string) => void;
}> = ({ acc, onStart, onFail, onDone, onPage }) => {
  const { openSnackbar } = useSnackbar();
  const [mode, setMode] = useState<"in" | "new">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [pick, setPick] = useState<Pick>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [err, setErr] = useState("");
  const [shake, setShake] = useState(false);
  const [resetting, setResetting] = useState(false);
  const pwRef = useRef<HTMLInputElement>(null);
  const hiRef = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
  useEffect(() => {
    if (phase === "in") later(() => hiRef.current?.focus(), reduced() ? 0 : 600);
  }, [phase]);

  const busy = phase === "busy" || phase === "ok" || phase === "in";

  const attempt = async (which: Exclude<Pick, null>, fn: () => Promise<boolean>) => {
    if (busy) return;
    setErr("");
    setPick(which);
    setPhase("busy");
    onStart();
    const ok = await fn();
    if (ok) {
      setPhase("ok");
      setPassword("");
      later(() => setPhase("in"), reduced() ? 150 : which === "email" ? 650 : 900);
      return;
    }
    onFail();
    const msg = getAccount().error;
    setPhase("idle");
    setPick(which === "email" ? "email" : null);
    // Lỗi rỗng nghĩa là người dùng tự đóng cửa sổ đăng nhập: trở lại yên lặng
    setErr(msg);
    if (which === "email" && msg) {
      setShake(false);
      requestAnimationFrame(() => setShake(true));
      later(() => setShake(false), 520);
      later(() => pwRef.current?.select(), 30);
    }
    if (which === "email" && !msg) setPick(null);
  };

  const providerLabel = (p: "apple" | "google") =>
    p === "apple"
      ? mode === "in" ? tr("Đăng nhập bằng Apple", "Sign in with Apple") : tr("Đăng ký bằng Apple", "Sign up with Apple")
      : mode === "in" ? tr("Đăng nhập bằng Google", "Sign in with Google") : tr("Đăng ký bằng Google", "Sign up with Google");
  const name = whoOf(acc);
  const initial = (name.trim()[0] || "?").toUpperCase();
  const providerPicked = pick === "apple" || pick === "google";
  const isErrMsg = !providerPicked && !!err && pick === null;

  const liveMsg =
    providerPicked && phase === "busy"
      ? pick === "apple" ? tr("Đang mở Apple…", "Opening Apple…") : tr("Đang mở Google…", "Opening Google…")
      : providerPicked && (phase === "ok" || phase === "in")
        ? tr("Đã đăng nhập", "Signed in")
        : isErrMsg ? err : "";

  const providers: ("apple" | "google")[] = [];
  if (CAN_APPLE) providers.push("apple");
  if (CAN_GOOGLE) providers.push("google");

  const capsCheck = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") setCaps(e.getModifierState("CapsLock"));
  };

  return (
    <div className={"u062" + (phase === "in" ? " is-in" : "")}>
      <div className="u062-pane u062-login" aria-hidden={phase === "in"} {...inert(phase === "in")}>
        <div className="acc-tabs" role="tablist" aria-label={tr("Đăng nhập hoặc đăng ký", "Sign in or sign up")}>
          <button type="button" role="tab" aria-selected={mode === "in"} className={mode === "in" ? "on" : ""} disabled={busy} onClick={() => { setMode("in"); setErr(""); }}>{tr("Đăng nhập", "Sign in")}</button>
          <button type="button" role="tab" aria-selected={mode === "new"} className={mode === "new" ? "on" : ""} disabled={busy} onClick={() => { setMode("new"); setErr(""); }}>{tr("Đăng ký", "Sign up")}</button>
        </div>
        <h2 className="ps-title">{mode === "in" ? tr("Đăng nhập", "Sign in") : tr("Đăng ký tài khoản mới", "Create an account")}</h2>
        <p className="ps-desc">{tr("Dùng chung tài khoản với trò chơi DalatEvent. Chúng tôi chỉ lưu danh sách mục bạn đã thêm vào lịch trình.", "Shared with the DalatEvent game. We only store the items you add to your plan.")}</p>

        <div className={"u066" + (providerPicked ? " is-pick" : "") + (pick === "email" && busy ? " is-mail" : "")}>
          {providers.length > 0 && (
            <ul className="u066-list">
              {providers.map((p, i) => {
                const mine = pick === p;
                const gone = (providerPicked && !mine) || (pick === "email" && busy);
                const st = mine && phase === "busy" ? " busy" : mine && (phase === "ok" || phase === "in") ? " ok" : "";
                return (
                  <li key={p} className={"u066-it" + (gone ? " gone" : "")} style={{ "--i": i } as React.CSSProperties} aria-hidden={gone || undefined}>
                    <div className="u066-in">
                      <button
                        type="button"
                        className={"u066-b u066-" + p + st}
                        disabled={busy}
                        tabIndex={gone ? -1 : undefined}
                        aria-busy={mine && phase === "busy"}
                        onClick={() => attempt(p, p === "apple" ? signInApple : signInGoogle)}
                      >
                        <span className="u066-ic">{p === "apple" ? <AppleIcon /> : <GoogleIcon />}</span>
                        {mine && (phase === "ok" || phase === "in") ? (
                          <span className="u066-tx">{tr("Tiếp tục với tên ", "Continue as ")}{name}{acc.email && acc.email !== name && <small>{acc.email}</small>}</span>
                        ) : (
                          <span className="u066-tx">{providerLabel(p)}</span>
                        )}
                        <State cls="u066-st" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className={"u066-msg" + (isErrMsg ? " is-err" : "")} aria-live="polite" role={isErrMsg ? "alert" : undefined}>{liveMsg}</p>
          {providers.length > 0 && <div className="u066-or"><span>{tr("hoặc dùng email", "or use email")}</span></div>}

          <form
            className={"u062-form u066-mail" + (shake ? " is-no" : "")}
            aria-hidden={providerPicked || undefined}
            onSubmit={(e) => {
              e.preventDefault();
              attempt("email", () => (mode === "in" ? signInEmail(email, password) : registerEmail(email, password)));
            }}
          >
            <label className="u062-f">
              <span>Email</span>
              <span className={"u062-box" + (pick === "email" && err ? " bad" : "")}>
                <input type="email" required autoComplete="email" inputMode="email" value={email} disabled={busy || providerPicked} onChange={(e) => { setEmail(e.target.value); if (err) setErr(""); }} />
              </span>
            </label>
            <label className="u062-f">
              <span>{mode === "in" ? tr("Mật khẩu", "Password") : tr("Đặt mật khẩu (ít nhất 6 ký tự)", "Choose a password (at least 6 characters)")}</span>
              <span className={"u062-box" + (pick === "email" && err ? " bad" : "")}>
                <input
                  ref={pwRef}
                  type={show ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={mode === "in" ? "current-password" : "new-password"}
                  value={password}
                  disabled={busy || providerPicked}
                  onChange={(e) => { setPassword(e.target.value); if (err) setErr(""); }}
                  onKeyDown={capsCheck}
                  onKeyUp={capsCheck}
                  onBlur={() => setCaps(false)}
                />
                <button type="button" className="u062-eye" aria-pressed={show} aria-label={show ? tr("Ẩn mật khẩu", "Hide password") : tr("Hiện mật khẩu", "Show password")} disabled={busy || providerPicked} onClick={() => setShow(!show)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path className="u062-lid" d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
                    <circle className="u062-pupil" cx="12" cy="12" r="3" />
                    <path className="u062-slash" d="M4.5 4.5l15 15" />
                  </svg>
                </button>
              </span>
            </label>
            <p className="u062-caps" hidden={!caps}>{tr("Đang bật Caps Lock", "Caps Lock is on")}</p>
            <div className={"u062-err" + (pick === "email" && err ? " is-on" : "")}>
              <p role="alert">{pick === "email" ? err : ""}</p>
            </div>
            {mode === "in" && (
              <div className="u062-row">
                <button
                  type="button"
                  className="u062-link"
                  disabled={busy || resetting || providerPicked}
                  onClick={async () => {
                    setResetting(true);
                    setPick("email");
                    const ok = await resetPassword(email);
                    setResetting(false);
                    if (ok) {
                      setErr("");
                      openSnackbar({ text: tr("Đã gửi email đặt lại mật khẩu. Hãy kiểm tra hộp thư", "Password reset email sent. Check your inbox"), type: "success", duration: 3200 });
                    } else setErr(getAccount().error);
                  }}
                >
                  {tr("Quên mật khẩu? Gửi email đặt lại", "Forgot password? Send reset email")}
                </button>
              </div>
            )}
            <button type="submit" className={"u062-go" + (pick === "email" && phase === "busy" ? " is-busy" : "") + (pick === "email" && (phase === "ok" || phase === "in") ? " is-ok" : "")} disabled={busy || providerPicked} aria-busy={pick === "email" && phase === "busy"}>
              <span className="u062-lb">{mode === "in" ? tr("Đăng nhập bằng email", "Sign in with email") : tr("Đăng ký bằng email", "Sign up with email")}</span>
              <State cls="u062-st" />
              <span className="u062-sr">{pick === "email" && phase === "busy" ? tr("Đang xử lý…", "Working…") : ""}</span>
            </button>
          </form>
        </div>

        <button type="button" className="acc-switch" disabled={busy} onClick={() => { setMode(mode === "in" ? "new" : "in"); setErr(""); }}>
          {mode === "in" ? tr("Chưa có tài khoản? Đăng ký", "No account yet? Sign up") : tr("Đã có tài khoản? Đăng nhập", "Have an account? Sign in")}
        </button>
        <p className="acc-note">{tr("Khi đăng nhập hoặc đăng ký, bạn đồng ý với ", "By signing in or signing up you agree to the ")}<button type="button" className="acc-link" onClick={() => onPage("/quyen-rieng-tu")}>{tr("chính sách quyền riêng tư", "privacy policy")}</button>{tr(" và ", " and ")}<button type="button" className="acc-link" onClick={() => onPage("/dieu-khoan")}>{tr("điều khoản sử dụng", "terms of use")}</button>.</p>
      </div>

      <div className="u062-pane u062-hi" aria-hidden={phase !== "in"} {...inert(phase !== "in")}>
        <div className="u062-av" aria-hidden="true"><span>{initial}</span></div>
        <h2 className="u062-hn">{mode === "new" && pick === "email" ? tr("Đã tạo tài khoản", "Account created") : tr("Chào mừng, ", "Welcome, ") + name}</h2>
        <p className="u062-hs">{mode === "new" && pick === "email" ? name : tr("Lịch trình của bạn sẽ tự đồng bộ trên tài khoản này.", "Your plan will sync to this account.")}</p>
        {mode === "new" && pick === "email" && <p className="u062-hs">{tr("Lịch trình của bạn sẽ tự đồng bộ trên tài khoản này.", "Your plan will sync to this account.")}</p>}
        <button ref={hiRef} type="button" className="u062-done" onClick={onDone}>{tr("Xong", "Done")}</button>
      </div>
    </div>
  );
};
