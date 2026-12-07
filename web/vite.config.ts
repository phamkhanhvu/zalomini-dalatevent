import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// Website tĩnh: kết quả build nằm trong dist/, đường dẫn tương đối nên đặt ở thư mục nào trên máy chủ cũng chạy,
// và dùng luôn làm phần giao diện cho app iOS (xem ../ios-app).
// SHARE_PAGES=1 (bản cho dalatevent.com): sau khi build, tạo thêm trang chia sẻ su-kien/<mã>/ có ảnh xem trước cho Facebook, Zalo.
export default defineConfig({
  base: "",
  plugins: [
    react({ jsxRuntime: "classic" }),
    (() => {
      let outDir = "dist";
      return {
        name: "dalatevent-share-pages",
        apply: "build" as const,
        configResolved(c: { root: string; build: { outDir: string } }) { outDir = path.resolve(c.root, c.build.outDir); },
        async closeBundle() {
          if (process.env.SHARE_PAGES !== "1") return;
          // @ts-ignore: tệp .mjs không có khai báo kiểu
          const { buildSharePages } = await import("./scripts/share-pages.mjs");
          await buildSharePages(outDir);
        },
      };
    })(),
  ],
  build: { outDir: "dist", emptyOutDir: true },
});
