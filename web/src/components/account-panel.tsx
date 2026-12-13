import React, { FC, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Sheet, useSnackbar } from "../ui";
import { deleteAccount, deleteNeeds, getAccount, loadAccount, onAccount, signOutAccount, wasLinked, wipeCloud } from "../platform/account";
import { SignInCard } from "./sign-in-card";
import { LangSelect } from "./lang-select";
import { tr } from "../i18n";

/** Trạng thái mở bảng tài khoản, dùng chung cho nút trên thanh đầu trang và dải ở trang Lịch trình */
let sheetOpen = false;
const openSubs = new Set<() => void>();
const setSheet = (v: boolean) => {
  sheetOpen = v;
  openSubs.forEach((fn) => fn());
};
export const openAccount = () => {
  setSheet(true);
  loadAccount();
};
function useSheetOpen() {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((n) => n + 1);
    openSubs.add(fn);
    return () => {
      openSubs.delete(fn);
    };
  }, []);
  return sheetOpen;
}

function useAccount() {
  const [, force] = useState(0);
  useEffect(() => onAccount(() => force((n) => n + 1)), []);
  return getAccount();
}

const whoOf = (acc: ReturnType<typeof getAccount>) => acc.name || acc.email || tr("tài khoản của bạn", "your account");

/** Dải tài khoản trên trang Lịch trình */
export const AccountPanel: FC = () => {
  const acc = useAccount();
  const signedIn = acc.status === "in";
  return (
    <button type="button" className={"acc-strip" + (signedIn ? " is-in" : "")} onClick={openAccount}>
      <span className="acc-dot" aria-hidden="true" />
      <span className="acc-text">
        {signedIn ? (
          <React.Fragment><b>{acc.syncing ? tr("Đang đồng bộ…", "Syncing…") : acc.error ? tr("Chưa đồng bộ được", "Not synced yet") : tr("Đã đồng bộ", "Synced")}</b><i>{whoOf(acc)}</i></React.Fragment>
        ) : (
          <React.Fragment><b>{tr("Đăng nhập hoặc đăng ký", "Sign in or sign up")}</b><i>{tr("Để xem lịch trình này trên máy khác", "To see this plan on other devices")}</i></React.Fragment>
        )}
      </span>
      <span className="acc-go">{signedIn ? tr("Tài khoản", "Account") : tr("Mở", "Open")}</span>
    </button>
  );
};

/** Nút tài khoản ở góc trên bên phải, có trên mọi trang */
export const AccountButton: FC = () => {
  const acc = useAccount();
  const signedIn = acc.status === "in";
  const initial = (whoOf(acc).trim()[0] || "?").toUpperCase();
  return (
    <button type="button" className={"acc-top" + (signedIn ? " is-in" : "")} onClick={openAccount} aria-label={signedIn ? tr("Tài khoản: ", "Account: ") + whoOf(acc) : tr("Đăng nhập hoặc đăng ký", "Sign in or sign up")}>
      {signedIn ? <span className="acc-avatar" aria-hidden="true">{initial}</span> : tr("Đăng nhập", "Sign in")}
    </button>
  );
};

/** Bảng tài khoản: đăng nhập, đăng ký, đăng xuất, xóa. Chỉ đặt một lần trong khung trang. */
export const AccountSheet: FC = () => {
  const acc = useAccount();
  const navigate = useNavigate();
  const { openSnackbar } = useSnackbar();
  const open = useSheetOpen();
  const setOpen = setSheet;
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [agree, setAgree] = useState(false);
  // Vừa đăng nhập trong lần mở này: giữ khung đăng nhập để hiện màn chào; mỗi lần mở bảng thì khung được dựng lại từ đầu
  const [justIn, setJustIn] = useState(false);
  const [round, setRound] = useState(0);

  // Máy đã từng đăng nhập thì tải phần tài khoản ngay để đồng bộ; chưa thì chờ người dùng bấm
  useEffect(() => {
    if (wasLinked()) loadAccount();
  }, []);

  useEffect(() => {
    if (!open) return;
    setDeleting(false);
    setAgree(false);
    setConfirmWipe(false);
    setPassword("");
    setJustIn(false);
    setRound((n) => n + 1);
  }, [open]);
  const act = async (fn: () => Promise<boolean>) => {
    setBusy(true);
    const ok = await fn();
    setBusy(false);
    if (ok) {
      setPassword("");
      setOpen(false);
    }
  };
  const signedIn = acc.status === "in";
  const who = whoOf(acc);

  return (
    <React.Fragment>
      <Sheet visible={open} onClose={() => setOpen(false)}>
        <div className="ps acc">
          {/* Chọn ngôn ngữ hiển thị (thay nút VI/EN cũ ở thanh đầu trang); không cần đăng nhập */}
          {!(signedIn && deleting) && <LangSelect className="acc-lang" />}
          {acc.status === "loading" || acc.status === "off" ? (
            <p className="acc-note">{acc.error || tr("Đang tải…", "Loading…")}</p>
          ) : signedIn && deleting ? (
            <form
              className="acc-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (!agree) return;
                act(async () => {
                  const ok = await deleteAccount(password);
                  if (ok) openSnackbar({ text: tr("Đã xóa tài khoản. Lịch trình trên máy này vẫn được giữ", "Account deleted. Your plan on this device is kept"), duration: 3200 });
                  return ok;
                });
              }}
            >
              <h2 className="ps-title">{tr("Xóa tài khoản", "Delete account")}</h2>
              <p className="ps-desc">{tr("Tài khoản ", "The account ")}<b>{who}</b>{tr(" sẽ bị xóa hẳn và ", " will be deleted permanently and ")}<b>{tr("không khôi phục được", "cannot be restored")}</b>{tr(". Những thứ bị xóa cùng:", ". Also deleted:")}</p>
              <ul className="acc-list">
                <li>{tr("Lịch trình đã đồng bộ trên tài khoản", "The plan synced to your account")}</li>
                <li>{tr("Toàn bộ tiến trình trong trò chơi DalatEvent và dòng của bạn trên bảng xếp hạng", "All progress in the DalatEvent game and your leaderboard entry")}</li>
              </ul>
              <p className="acc-note">{tr("Lịch trình trên máy này vẫn được giữ. Gian hàng bạn đang sở hữu trong trò chơi không tự xóa được; muốn xóa hãy liên hệ theo trang chính sách quyền riêng tư.", "Your plan on this device is kept. Stalls you own in the game cannot be removed automatically; contact us via the privacy policy page to remove them.")}</p>
              {deleteNeeds() === "password" && (
                <label>{tr("Nhập mật khẩu để xác nhận", "Enter your password to confirm")}<input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
              )}
              {deleteNeeds() === "google" && <p className="acc-note">{tr("Bấm nút xóa sẽ mở cửa sổ Google để bạn xác nhận lại tài khoản.", "Tapping delete opens Google so you can confirm your account.")}</p>}
              {deleteNeeds() === "apple" && <p className="acc-note">{tr("Bấm nút xóa sẽ mở bước xác nhận của Apple. Quyền đăng nhập bằng Apple của DalatEvent cũng được thu hồi.", "Tapping delete opens Apple's confirmation. DalatEvent's Sign in with Apple access is also revoked.")}</p>}
              <label className="acc-check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>{tr("Tôi hiểu việc này không hoàn tác được", "I understand this cannot be undone")}</span></label>
              {acc.error && <p className="acc-err" role="alert">{acc.error}</p>}
              <div className="ps-actions">
                <button type="button" className="btn btn-line" disabled={busy} onClick={() => setDeleting(false)}>{tr("Quay lại", "Back")}</button>
                <button type="submit" className="btn btn-danger" disabled={busy || !agree}>{busy ? tr("Đang xóa…", "Deleting…") : tr("Xóa hẳn tài khoản", "Delete account permanently")}</button>
              </div>
            </form>
          ) : signedIn && !justIn ? (
            <React.Fragment>
              <h2 className="ps-title">{tr("Tài khoản", "Account")}</h2>
              <p className="ps-desc">{tr("Đang đăng nhập bằng ", "Signed in as ")}<b>{who}</b>{tr(". Lịch trình của bạn được lưu trên tài khoản này và tự cập nhật giữa các máy.", ". Your plan is saved to this account and syncs across devices.")}</p>
              {acc.error && <p className="acc-err" role="alert">{acc.error}</p>}
              <div className="ps-actions">
                <button type="button" className="btn btn-line" disabled={busy} onClick={() => act(async () => { await signOutAccount(); openSnackbar({ text: tr("Đã đăng xuất. Lịch trình vẫn còn trên máy này", "Signed out. Your plan stays on this device"), duration: 2600 }); return true; })}>{tr("Đăng xuất", "Sign out")}</button>
                {!confirmWipe ? (
                  <button type="button" className="btn btn-line" onClick={() => setConfirmWipe(true)}>{tr("Xóa lịch trình trên tài khoản", "Delete plan from account")}</button>
                ) : (
                  <button type="button" className="btn btn-danger" disabled={busy} onClick={() => act(async () => { const ok = await wipeCloud(); if (ok) openSnackbar({ text: tr("Đã xóa bản trên tài khoản và đăng xuất", "Deleted the account copy and signed out"), duration: 2600 }); setConfirmWipe(false); return ok; })}>{tr("Bấm lần nữa để xóa", "Tap again to delete")}</button>
                )}
              </div>
              <p className="acc-note">{tr("Xóa lịch trình trên tài khoản không xóa tài khoản và không ảnh hưởng tiến trình trong trò chơi. Bản trên máy này vẫn được giữ.", "Deleting the plan does not delete your account or game progress. The copy on this device is kept.")}</p>
              <button type="button" className="acc-switch" onClick={() => { setOpen(false); navigate("/quan-tri"); }}>{tr("Quản trị nội dung", "Content admin")}</button>
              <button type="button" className="acc-switch acc-del" onClick={() => { setDeleting(true); setAgree(false); setPassword(""); }}>{tr("Xóa tài khoản", "Delete account")}</button>
            </React.Fragment>
          ) : (
            <SignInCard
              key={round}
              acc={acc}
              onStart={() => setJustIn(true)}
              onFail={() => setJustIn(false)}
              onDone={() => setOpen(false)}
              onPage={(path) => { setOpen(false); navigate(path); }}
            />
          )}
        </div>
      </Sheet>
    </React.Fragment>
  );
};
