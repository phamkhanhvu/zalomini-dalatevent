/**
 * Thông báo đẩy khi có ưu đãi mới (Firebase Cloud Messaging), chỉ có trong app cài trên máy.
 * - Mặc định TẮT. App không xin quyền và không tạo mã thiết bị cho tới khi người dùng tự bật công tắc.
 * - Bật: xin quyền thông báo, lấy mã thiết bị (FCM token), đăng ký chủ đề "deals".
 * - Tắt: bỏ đăng ký chủ đề và xoá mã thiết bị.
 * Quy định 4.5.4 của Apple: thông báo quảng cáo phải được người dùng đồng ý rõ ràng trong app và tắt được trong app.
 */
import { Capacitor, registerPlugin } from "@capacitor/core";
import { IS_NATIVE, storage } from "../utils/device";
import { pushRoute } from "../utils/deals";

type Perm = "prompt" | "prompt-with-rationale" | "granted" | "denied";
interface NativeMessaging {
  checkPermissions(): Promise<{ receive: Perm }>;
  requestPermissions(): Promise<{ receive: Perm }>;
  getToken(): Promise<{ token: string }>;
  deleteToken(): Promise<void>;
  subscribeToTopic(o: { topic: string }): Promise<void>;
  unsubscribeFromTopic(o: { topic: string }): Promise<void>;
  addListener(name: "notificationActionPerformed", fn: (e: { notification?: { data?: unknown } }) => void): Promise<unknown>;
}

/** Chủ đề nhận thông báo ưu đãi. Ban quản trị gửi tới chủ đề này. */
export const DEALS_TOPIC = "deals";
const KEY = "dalatevent.push.deals";
// Bản app cũ (1.0.2 trở về trước) chưa có phần nhận thông báo: ẩn hẳn công tắc
const Native = IS_NATIVE && Capacitor.isPluginAvailable("FirebaseMessaging") ? registerPlugin<NativeMessaging>("FirebaseMessaging") : null;

export const pushAvailable = () => !!Native;
export const dealsPushOn = () => !!Native && storage.get(KEY) === "1";

/**
 * Có nên mời người dùng bật thông báo không: chưa bật, chưa tự tắt trong app, và máy chưa chặn thông báo của DalatEvent.
 * Quyền "granted" vẫn mời: Android 12 trở về trước cho sẵn quyền, và iPhone có thể đã cho quyền khi đặt nhắc lịch,
 * nhưng máy đó vẫn chưa đăng ký nhận thông báo chung.
 */
export async function pushCanAsk(): Promise<boolean> {
  if (!Native || storage.get(KEY) === "0") return false;
  try {
    const p = await Native.checkPermissions();
    return p.receive !== "denied";
  } catch {
    return false;
  }
}

export type PushResult = "on" | "off" | "denied" | "error";
/** Bật hoặc tắt nhận thông báo ưu đãi. "denied" = quyền thông báo của máy đang tắt cho DalatEvent. */
export async function setDealsPush(on: boolean): Promise<PushResult> {
  if (!Native) return "error";
  if (!on) {
    await Native.unsubscribeFromTopic({ topic: DEALS_TOPIC }).catch(() => undefined);
    await Native.deleteToken().catch(() => undefined);
    storage.set(KEY, "0");
    return "off";
  }
  try {
    const p = await Native.requestPermissions();
    if (p.receive !== "granted") return "denied";
    await Native.getToken();
    await Native.subscribeToTopic({ topic: DEALS_TOPIC });
    storage.set(KEY, "1");
    return "on";
  } catch {
    return "error";
  }
}

/** Gọi một lần khi mở app: bấm vào thông báo thì mở đúng ưu đãi; giữ công tắc khớp với quyền của máy. */
export function initPush() {
  if (!Native) return;
  Native.addListener("notificationActionPerformed", (e) => {
    window.location.hash = "#" + pushRoute(e.notification?.data);
  }).catch(() => undefined);
  if (storage.get(KEY) !== "1") return;
  Native.checkPermissions()
    .then((p) => {
      // Người dùng đã tắt thông báo trong Cài đặt của máy: coi như đã tắt, không tự xin lại
      if (p.receive !== "granted") storage.set(KEY, "0");
      else return Native.subscribeToTopic({ topic: DEALS_TOPIC });
    })
    .catch(() => undefined);
}
