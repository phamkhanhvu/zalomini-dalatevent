// Bật quyền "Push Notifications" cho App ID vn.sensegroup.dalatevent qua App Store Connect API (chạy trong GitHub Actions).
// Cần để bước ký tự động của Xcode cấp được hồ sơ có quyền nhận thông báo đẩy. Chạy lại nhiều lần không sao: đã bật thì bỏ qua.
// Khóa API đọc từ biến môi trường ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8 (secret), không in ra nhật ký.
import crypto from "node:crypto";

const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8 } = process.env;
const BUNDLE = "vn.sensegroup.dalatevent";
if (!ASC_KEY_ID || !ASC_ISSUER_ID || !ASC_KEY_P8) throw new Error("Thiếu khóa App Store Connect API");

const b64u = (b) => Buffer.from(b).toString("base64url");
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: "ES256", kid: ASC_KEY_ID, typ: "JWT" }));
  const body = b64u(JSON.stringify({ iss: ASC_ISSUER_ID, iat: now, exp: now + 10 * 60, aud: "appstoreconnect-v1" }));
  const sig = crypto.sign("sha256", Buffer.from(head + "." + body), { key: ASC_KEY_P8, dsaEncoding: "ieee-p1363" });
  return head + "." + body + "." + b64u(sig);
}
async function api(method, url, body) {
  const res = await fetch("https://api.appstoreconnect.apple.com" + url, {
    method,
    headers: { Authorization: "Bearer " + token(), "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(`${method} ${url}\n` + ((json.errors || []).map((e) => `${e.status} ${e.code}: ${e.title} — ${e.detail || ""}`).join("\n") || text));
  return json;
}

const ids = await api("GET", `/v1/bundleIds?filter[identifier]=${BUNDLE}&limit=10`);
const bundle = (ids.data || []).find((b) => b.attributes?.identifier === BUNDLE);
if (!bundle) throw new Error("Không thấy App ID " + BUNDLE + " trong tài khoản Apple Developer");
const caps = await api("GET", `/v1/bundleIds/${bundle.id}/bundleIdCapabilities?limit=200`);
const have = (caps.data || []).map((c) => c.attributes?.capabilityType);
console.log("• Quyền đang bật:", have.join(", ") || "(chưa có)");
if (have.includes("PUSH_NOTIFICATIONS")) {
  console.log("• Push Notifications đã bật sẵn, không đổi gì.");
} else {
  await api("POST", "/v1/bundleIdCapabilities", {
    data: { type: "bundleIdCapabilities", attributes: { capabilityType: "PUSH_NOTIFICATIONS" }, relationships: { bundleId: { data: { type: "bundleIds", id: bundle.id } } } },
  });
  console.log("• Đã bật Push Notifications cho", BUNDLE);
}
