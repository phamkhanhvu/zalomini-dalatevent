# Icon app DalatEvent (chốt 01.12.2026)

Phương án 1 "ghim trắng, nền cam", chủ dự án chọn trong 10 phương án. Dùng từ bản app 1.0.3. Logo chính thức (có chữ DALAT EVENT .COM) không đổi; icon chỉ bỏ chữ để rõ ở cỡ nhỏ.

- `icon.svg`: bản gốc 1024 × 1024, tràn khung. Đã xuất ra `ios-app/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png` và `ios-app/assets/icon-only.png` (PNG RGB, không có kênh trong suốt như App Store yêu cầu).
- `android-foreground.svg`: lớp trước của icon thích ứng Android (ghim và sao thu về 60% để nằm trong vùng an toàn). Lớp nền là màu `#F15A25` trong `res/values/ic_launcher_background.xml`. Các tệp `mipmap-*/ic_launcher*.png` xuất từ đây.
- `play-store-512.png`: icon cho trang Google Play, tải lên Play Console khi phát hành bản Android có icon mới.
- `web/`: favicon, apple-touch-icon, icon-192, icon-512 theo icon mới, ĐỂ SẴN, chưa dùng. Khi bản 1.0.3 lên App Store thì chép đè vào `web/public/` để web, trang dalatevent.com/app và App Store cùng một icon.
