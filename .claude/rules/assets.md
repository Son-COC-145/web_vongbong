---
paths:
  - "image/**"
  - "src/assets/**"
---

# Hình ảnh

- `image/pageN/` là file gốc từ người thiết kế: chỉ đọc. Không sửa, đổi tên, xoá; không import vào `src`.
- Ảnh dùng trên web nằm ở `src/assets/<trang>/`, tạo từ file gốc bằng `.claude/skills/new-page/scripts/export-webp.mjs`. Đặt tên `<nội-dung>-<bề rộng>.webp`.
- File gốc có thể rộng tới 8000px. Dùng `inspect-layers.mjs` để xem bản thu nhỏ trong `.visual/`, đừng mở trực tiếp.
- `src/assets/home/scene-right-*.webp` được ghép từ `web 2.png` (vòng cung, người đánh trống, ngựa) và `web 5.png` (người kéo nhị) vì người kéo nhị đứng giữa hai phần của cùng một file. Xuất lại từ một file gốc sẽ làm mất nhân vật này.
- Hai logo đơn vị được tách nền từ `web 3.png`.
