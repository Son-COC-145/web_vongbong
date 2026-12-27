---
paths:
  - "image/**"
  - "src/assets/**"
---

# Hình ảnh

- `image/web.pdf` và `image/pageN/` là file gốc từ người thiết kế: chỉ đọc. Không sửa, đổi tên, xoá; không import vào `src`.
- Ảnh dùng trên web nằm ở `src/assets/<trang>/`, tạo từ file gốc bằng `.claude/skills/new-page/scripts/export-webp.mjs`. Đặt tên `<nội-dung>-<bề rộng>.webp`.
- File gốc có thể rộng tới 8000px. Dùng `inspect-layers.mjs` để xem bản thu nhỏ trong `.visual/`, đừng mở trực tiếp. `web.pdf` nặng 207 MB, công cụ Read không mở được: dùng `read-pdf.py`.
- Chữ nằm trong PNG có thể đã cũ. Ví dụ `page3/W31.png` ghi "TRÌNH DIỄN" còn PDF ghi "BIỂU DIỄN". Luôn chép chữ từ PDF.
- Hình không có PNG riêng thì tách từ PDF bằng `read-pdf.py --image <số>`: `program/lute-player`, `program/rings`, `trailer/ring`, `trailer/drummer`, `contact/puppet-face`. Các ảnh `program/space-*` được cắt từ `page3/w34.png`.
- `image/web.pdf` vượt giới hạn 100 MB mỗi file của GitHub. Hỏi khách trước khi đưa vào git.
- `src/assets/home/scene-*.webp` (cảnh múa rối) tạo bằng `.claude/skills/new-page/scripts/hero-scene.py`, không ghép tay từ PNG hay ảnh nhúng: PDF trộn màu CMYK và có khung cắt, ghép lại sẽ sai màu vòng vàng và lộ phần ngựa bị che. Phần nền hồng 700 đơn vị bên trái là vẽ thêm, không có trong PDF. Script cũng xuất các lớp rời `home/intro/*-{small,large}.webp` cho hiệu ứng mở trang và in ra toạ độ để chép vào `HeroIntro.module.css`.
- Hai logo đơn vị được tách nền từ `web 3.png`.
- Bản lớn để phóng to nằm ở `src/assets/<trang>/full/`, tạo bằng `.claude/skills/new-page/scripts/export-full.py`. Phải cùng khung cắt với ảnh nhỏ (script tự so và in độ lệch), nếu không lúc phóng to hình sẽ giật. Ba vé được xoay đứng để đọc được chữ.
- `src/assets/home/intro/music.mp3`: nhạc mở màn "Bừng sáng" (khách chọn 23/12/2026), tự phối từ bản thu đàn tranh, trống, cồng thật của [VCSL](https://github.com/sgossner/VCSL) (Versilian Community Sample Library), giấy phép CC0 nên không bắt buộc ghi nguồn. Thay nhạc khác thì phải có giấy phép rõ ràng.
- Video trailer: bản gốc 54 MB `image/00_MASTER_TVC_*.mp4` không đưa vào git (`.gitignore`). Bản dùng trên web là `src/assets/trailer/trailer-1080.mp4` (60 hình/giây, H.264 CRF 26) và `trailer-720.mp4` cho điện thoại (cũng 60 hình/giây vì khách muốn mượt, CRF 23), nén bằng ffmpeg với `-movflags +faststart`.
- `src/assets/trailer/shadow-*.webp`: hình bóng cho rạp rối, tạo bằng `.claude/skills/new-page/scripts/export-shadows.mjs`.
