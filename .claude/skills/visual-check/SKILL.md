---
name: visual-check
description: Chụp trang web ở nhiều cỡ màn hình, tự bắt lỗi tràn ngang, ảnh méo, chữ quá nhỏ, lỗi console, và so điểm ảnh với bản thiết kế. Dùng sau mỗi thay đổi giao diện (tsx, css, ảnh) trước khi báo xong, hoặc khi người dùng nói "check lại giao diện", "lệch", "không giống thiết kế".
argument-hint: "[đường dẫn trang]"
---

# Kiểm tra giao diện

```bash
node .claude/skills/visual-check/scripts/visual-check.mjs / --design "image/page1/<thiết kế>.jpg"
```

- Trang chủ ghép từ nhiều thiết kế: so từng phần bằng `--section "#gioi-thieu" --design <thiết kế của phần đó>`.
- Trên desktop, script báo lỗi nếu có section không cao đúng một màn hình. Hai biên thì phải tự so bằng mắt với ảnh gốc.
- Đối số đầu là đường dẫn trang (`/`, `/gioi-thieu`). Bỏ `--design` nếu trang chưa có thiết kế.
- `--sizes 1917x912,390x844` để chỉ chụp vài cỡ khi đang sửa. Lần cuối luôn chạy đủ các cỡ mặc định.
- Khi người dùng gửi ảnh chụp màn hình, thêm đúng cỡ cửa sổ của họ (trừ thanh trình duyệt và taskbar). 1917x912 là cỡ của khách.
- Script dùng dev server ở cổng 5173 nếu đang chạy, không thì tự mở rồi tự tắt. Server ở cổng khác thì truyền `--url`.

Sau khi chạy, **mở các ảnh trong `.visual/check/<trang>/`** và xem, vì script không biết bố cục đẹp hay xấu:

1. `so-sanh.png`: phần khác biệt ở dưới phải gần đen, trừ viền chữ do khác font.
2. `1917x912.png`: các cụm hình có sát nhau như thiết kế không.
3. `390x844.png` và `820x1180.png`: thứ tự đọc, khoảng trống, chữ có đè lên hình không.

Nếu có thay đổi ở `Header`, thử cả menu điện thoại: mở, bấm Escape, bấm một mục.

Báo kết quả đúng như đã thấy, kể cả lỗi chưa sửa.
