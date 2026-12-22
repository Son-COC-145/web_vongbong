# VỌNG BÓNG

Website giới thiệu sự kiện trình diễn nghệ thuật VỌNG BÓNG. React 19, TypeScript, Vite, TanStack Router, CSS Modules. Chỉ có frontend, giao diện tiếng Việt.

## Lệnh

- `npm run dev`: dev server ở cổng 5173. Vite chỉ cho một server mỗi dự án, nên dùng server đang mở nếu có, đừng mở thêm hoặc tắt server của người dùng.
- `npm run typecheck`, `npm run lint`: chạy nhanh khi đang sửa.
- `npm run build`: phải qua trước khi báo xong.

## Cấu trúc

- `image/pageN/`: thiết kế gốc, chỉ đọc. Mỗi thư mục là một màn hình: một ảnh toàn cảnh và các PNG thành phần.
- Web là **một trang dài** (khách đã chốt): mỗi thiết kế là một section, nối tiếp trong `src/pages/HomePage.tsx`, trên desktop mỗi section vừa khít một màn hình và giữ hai biên đúng tỉ lệ ảnh gốc (cách làm ở `.claude/rules/ui.md`). page1 = `HeroSection`, page2 = `AboutSection`.
- `src/sections/`: các section. `src/components/`: phần dùng chung.
- `src/router.tsx`: mục menu chưa có thiết kế đang dùng route tạm `PlaceholderPage`.
- `src/styles/global.css`: màu, font, đơn vị `--u`.
- `src/assets/<trang>/`: ảnh WebP đã tối ưu.
- `.visual/`: ảnh chụp và bản xem trước tạm, không đưa vào git.

## Cách làm việc

- Trả lời và viết comment bằng tiếng Việt. Tên biến, file, component bằng tiếng Anh.
- Bám sát bản thiết kế. Chỗ nào buộc phải khác thì nói rõ.
- Màn hình mới: dùng skill `new-page`. Sửa giao diện: dùng skill `visual-check` trước khi báo xong.
- Không bịa nội dung (ngày giờ, giá vé, địa chỉ, tên đơn vị). Thiếu thì hỏi.
- Hỏi trước khi thêm thư viện mới vào `dependencies`.

## Chưa chốt với khách

- Logo cam ngoài cùng bên trái là của đơn vị nào (`alt` đang ghi tạm "Logo đơn vị đồng hành" trong `Header.tsx`).
