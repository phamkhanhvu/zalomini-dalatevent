# Thông báo đẩy khi có ưu đãi mới

Có từ bản app 1.0.3 (iOS và Android). Web không có thông báo đẩy; web và app đều có nhãn "Mới" cho ưu đãi chưa xem.

## Cách hoạt động
- Mặc định tắt. Người dùng tự bật công tắc "Nhận thông báo ưu đãi" ở trang Ưu đãi hoặc trang Lịch trình. Lúc đó app mới xin quyền thông báo, lấy mã thiết bị (FCM token) và đăng ký chủ đề `deals`. Tắt công tắc thì bỏ đăng ký và xoá mã.
- Apple yêu cầu (mục 4.5.4): thông báo quảng cáo phải được người dùng đồng ý rõ trong app và tắt được trong app. Không gửi thông báo ưu đãi cho ai chưa bật công tắc; không dùng thông báo cho việc khác ngoài ưu đãi khi chưa có công tắc riêng.
- DalatEvent không lưu mã thiết bị ở đâu cả; chỉ gửi theo chủ đề.
- Mã nguồn: `web/src/platform/push.ts`, `web/src/components/deals-push.tsx`, `ios-app/ios/App/App/AppDelegate.swift`, `App.entitlements` (`aps-environment`), `Info.plist` (`FirebaseMessagingAutoInitEnabled` = false), `AndroidManifest.xml`.

## Việc chủ dự án phải tự làm một lần (liên quan tới khoá bí mật)
1. Apple Developer → Certificates, Identifiers & Profiles → Keys → tạo khoá có bật "Apple Push Notifications service (APNs)", tải tệp `.p8` về máy (chỉ tải được một lần).
2. Firebase → Project settings → Cloud Messaging → Apple app `vn.sensegroup.dalatevent` → APNs Authentication Key → Upload: chọn tệp `.p8`, nhập Key ID và Team ID `LHRS82G34C`.
Không gửi tệp `.p8` qua chat, không đưa vào repo.

Tình trạng 30.11.2026: khoá đã tạo, tên "DalatEvent Push", Key ID `LF5X7MN85Q` (Sandbox & Production, Team Scoped). Tệp `AuthKey_LF5X7MN85Q.p8` đã tải về máy của chủ dự án và không tải lại được: cần cất một bản ở nơi an toàn. Chủ dự án đã tải khoá lên Firebase cùng ngày (dòng "Production APNs auth key" hiện Key ID `LF5X7MN85Q`, Team ID `LHRS82G34C`). Chưa thử gửi thông báo thật: cần một bản TestFlight 1.0.3.

Quyền Push Notifications của App ID được bật tự động khi chạy workflow "Đưa app iOS lên TestFlight" (`scripts/asc-push-capability.mjs`).

## Gửi một thông báo
Chỉ gửi bằng tay, sau khi ưu đãi đã công bố:
1. Trang quản trị → thẻ Ưu đãi → dưới ưu đãi đang áp dụng bấm "Soạn thông báo cho người dùng app" để lấy tiêu đề và nội dung gợi ý.
2. Mở Firebase → Messaging → tạo chiến dịch mới → Thông báo. Dán tiêu đề, nội dung.
3. Mục tiêu: Chủ đề (Topic) `deals`.
4. Tuỳ chọn bổ sung → Dữ liệu tuỳ chỉnh: khoá `deal`, giá trị là mã ưu đãi (bấm thông báo sẽ mở đúng ưu đãi đó). Không có khoá này thì mở trang Ưu đãi.
5. Xem lại rồi xuất bản. Mỗi ưu đãi chỉ gửi một lần.

## Khi nộp bản 1.0.3
- Nhãn quyền riêng tư trên App Store Connect và mục An toàn dữ liệu trên Google Play: khai thêm mã thiết bị dùng cho thông báo (Firebase Cloud Messaging), mục đích là chức năng của app, không dùng để theo dõi. CẦN XÁC MINH cách khai chính xác theo hướng dẫn hiện hành của Firebase trước khi sửa.
- Ghi chú cho người duyệt: thông báo chỉ gửi khi người dùng bật công tắc trong app; nêu đường tới công tắc.

## Thông báo chung (từ 1.0.4)
Trang quản trị → thẻ **Thông báo**: soạn tiêu đề/nội dung, chọn trang mở khi bấm, rồi gửi bằng tay trong Firebase tới chủ đề `deals` (chủ đề chung của mọi người đã bật thông báo). Dữ liệu tuỳ chỉnh `route` = trang trong app (vd `/chuong-trinh`); `deal` = mã ưu đãi. Không bao giờ tự gửi hàng loạt.
