---
name: new-page
description: Dựng một trang mới của website VỌNG BÓNG từ file thiết kế trong image/pageN (một ảnh toàn trang kèm các PNG thành phần). Dùng khi người dùng đưa thiết kế trang mới, nói "làm trang giới thiệu", "dựng page2", "tạo trang tiếp theo", hoặc thay trang tạm PlaceholderPage bằng trang thật.
argument-hint: "[thư mục thiết kế] [đường dẫn trang]"
---

# Dựng trang từ thiết kế

Yêu cầu: $ARGUMENTS

Nếu chưa rõ thư mục thiết kế ứng với trang nào, xem thiết kế trước, chỉ hỏi khi vẫn không suy ra được.

## 1. Đọc thiết kế

```bash
node .claude/skills/new-page/scripts/inspect-layers.mjs image/pageN
```

Mở ảnh toàn trang và từng bản xem trước trong `.visual/pageN/`. Xác định:

- ảnh nào là thiết kế toàn trang, ảnh nào là lớp thành phần, ảnh nào chỉ là nền kèm chữ (phần này dựng bằng HTML, không dùng làm ảnh)
- thứ tự trước/sau của các lớp ở chỗ chồng nhau
- phần nào đã có sẵn (`Header`), không dựng lại

Nếu ảnh toàn trang có viền xám quanh khung (như page2), cắt viền, lưu vào `.visual/pageN/thiet-ke.png` và dùng bản đó cho các bước sau.

Gạch chân đỏ dưới chữ và khung số ở góc ảnh là dấu của phần mềm thiết kế, bỏ qua.

## 2. Đo vị trí từng lớp

```bash
node .claude/skills/new-page/scripts/fit-layer.mjs "image/pageN/<thiết kế>.jpg" "image/pageN/<lớp>.png"
```

Kết quả là toạ độ theo `--u`, dùng thẳng trong CSS. Mỗi lớp mất khoảng 5–10 giây, nên chạy song song. Nếu báo không chắc chắn vì lớp bị che, thêm `--region x,y,w,h` (tỉ lệ 0–1) trỏ vào phần nhìn thấy trọn vẹn. Đừng ước lượng bằng mắt khi chưa thử cách này.

Nếu một lớp nằm xen giữa hai phần của cùng một PNG thì phải ghép hoặc tách ảnh; xem ghi chú về `scene-right` trong `.claude/rules/assets.md`.

## 3. Xuất ảnh

```bash
node .claude/skills/new-page/scripts/export-webp.mjs "image/pageN/<lớp>.png" src/assets/<trang>/<tên> 800,1400,2200
```

Bề rộng lớn nhất khoảng gấp đôi kích thước hiển thị trên màn hình 1920. Script tự cắt viền trong suốt, khớp với toạ độ ở bước 2.

## 4. Viết trang

- Web là một trang dài. Tạo `src/sections/<Tên>Section.tsx` và `.module.css` theo mẫu `AboutSection` và `.claude/rules/ui.md`, có `id` trùng đường dẫn cũ (vd `dat-ve`), rồi thêm vào `src/pages/HomePage.tsx`.
- Desktop: section cao `100svh`, vị trí ngang theo `--w`, dọc theo `--u`, cỡ hình và chữ theo `--s`. Xem `.claude/rules/ui.md` và làm theo mẫu `AboutSection`.
- Trong `Header.tsx`, đổi mục menu sang `{ to: '/', hash: '<id>' }`. Trong `src/router.tsx`, đổi route tạm thành `redirect` như `/gioi-thieu`.
- Tiêu đề section là `<h2>`; `<h1>` chỉ có ở `HeroSection`. Ảnh dùng `loading="lazy"`.
- Chép nguyên văn chữ trong thiết kế. Chữ nào đọc không chắc thì ghi lại để hỏi, không tự đoán hay bịa thêm nội dung.
- Phần dùng lại ở trang thứ hai mới tách thành component chung.

## 5. Kiểm tra

Dùng skill `visual-check` với `--design` là ảnh toàn trang và `--section "#<id>"`. Sửa đến khi hình trùng vị trí và ngắt dòng giống thiết kế, rồi chạy `npm run build`.

## 6. Bàn giao

Nói ngắn gọn: khác gì so với thiết kế, phần nào tự quyết (điện thoại, máy tính bảng), và những chỗ cần khách xác nhận.
