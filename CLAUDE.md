# VỌNG BÓNG

Website giới thiệu sự kiện trình diễn nghệ thuật VỌNG BÓNG. React 19, TypeScript, Vite, TanStack Router, CSS Modules. Chỉ có frontend, giao diện tiếng Việt.

## Lệnh

- `npm run dev`: dev server ở cổng 5173. Vite chỉ cho một server mỗi dự án, nên dùng server đang mở nếu có, đừng mở thêm hoặc tắt server của người dùng.
- `npm run typecheck`, `npm run lint`: chạy nhanh khi đang sửa.
- `npm run build`: phải qua trước khi báo xong.

## Cấu trúc

- `image/web.pdf`: bản thiết kế chuẩn, 6 trang, khổ 1920×1080 (trang 6 cao 730). `image/pageN/`: các PNG thành phần của từng trang. Cả hai chỉ đọc. PDF và PNG khác nhau thì theo PDF.
- Web là **một trang dài** (khách đã chốt): mỗi thiết kế là một section, nối tiếp trong `src/pages/HomePage.tsx`, trên desktop mỗi section vừa khít một màn hình và giữ hai biên đúng tỉ lệ ảnh gốc (cách làm ở `.claude/rules/ui.md`). Thứ tự theo trang PDF:

  | Trang | Section | id |
  |---|---|---|
  | 1 | `HeroSection` | (đầu trang) |
  | 2 | `AboutSection` | `gioi-thieu` |
  | 3 | `ProgramSection` | `hang-muc` |
  | 4 | `TrailerSection` | `hoat-dong` |
  | 5 | `TicketsSection` | `dat-ve` |
  | 6 | `ContactFooter` | `lien-he` |
- `src/sections/`: các section. `src/components/`: phần dùng chung.
- `src/router.tsx`: đường dẫn riêng như `/dat-ve` chuyển về đúng section. `PlaceholderPage` chỉ còn dùng cho trang không tồn tại.
- `src/styles/global.css`: màu, font, đơn vị `--u`.
- `src/assets/<trang>/`: ảnh WebP đã tối ưu.
- `.visual/`: ảnh chụp và bản xem trước tạm, không đưa vào git.

## Cách làm việc

- Trả lời và viết comment bằng tiếng Việt. Tên biến, file, component bằng tiếng Anh.
- Đây là đồ án môn thiết kế đồ hoạ, chấm khắt khe về độ giống thiết kế: đo từ PDF, không ước lượng bằng mắt. Chỗ nào buộc phải khác thì nói rõ.
- Màn hình mới: dùng skill `new-page`. Sửa giao diện: dùng skill `visual-check` trước khi báo xong.
- Không bịa nội dung (ngày giờ, giá vé, địa chỉ, tên đơn vị). Thiếu thì hỏi.
- Hỏi trước khi thêm thư viện mới vào `dependencies`.

## Chưa chốt với khách

- Khung Trailer trong thiết kế để trống, chưa có video.
- Mã vé ở trang đặt vé đang chép nguyên văn PDF: VB "BN - 01", VIP 1 và VIP 2 cùng "BT — 003", trong khi hình quạt vé ghi VB "BT — 003", VIP 1 "BS — 003", VIP 2 "BT — 003". (Hạng vé đã chốt: xanh VB, hồng VIP 1, vàng VIP 2.)
- Các mục Trợ giúp và Điều khoản chưa có nơi để dẫn tới, nên đang là chữ thường.
- Logo cam ngoài cùng bên trái là của đơn vị nào (`alt` đang ghi tạm "Logo đơn vị đồng hành" trong `Header.tsx`).
