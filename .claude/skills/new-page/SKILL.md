---
name: new-page
description: Dựng hoặc cập nhật một trang của website VỌNG BÓNG từ bản thiết kế image/web.pdf và các PNG thành phần trong image/pageN. Dùng khi người dùng đưa thiết kế trang mới, nói "làm trang giới thiệu", "dựng page2", "tạo trang tiếp theo", hoặc thay trang tạm PlaceholderPage bằng trang thật.
argument-hint: "[thư mục thiết kế] [đường dẫn trang]"
---

# Dựng trang từ thiết kế

Yêu cầu: $ARGUMENTS

Nếu chưa rõ thư mục thiết kế ứng với trang nào, xem thiết kế trước, chỉ hỏi khi vẫn không suy ra được.

## 1. Đọc thiết kế

```bash
python .claude/skills/new-page/scripts/read-pdf.py N
```

Script ghi `.visual/pdf/trang-N.png` (ảnh đối chiếu) và `trang-N.txt` (toạ độ, cỡ, màu của chữ, ảnh, hình vector). Đây là nguồn số đo chính; chữ cũng chép từ đây. Nếu số trang trong PDF đã đổi so với bảng trong `CLAUDE.md`, báo lại trước khi làm.

Sau đó xem các PNG thành phần:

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

Dùng thẳng số trong `trang-N.txt`. Chỉ khi trang không có trong PDF mới đo từ ảnh chụp:

```bash
node .claude/skills/new-page/scripts/fit-layer.mjs "image/pageN/<thiết kế>.jpg" "image/pageN/<lớp>.png"
```

Kết quả là toạ độ theo `--u`, dùng thẳng trong CSS. Mỗi lớp mất khoảng 5–10 giây, nên chạy song song. Nếu báo không chắc chắn vì lớp bị che, thêm `--region x,y,w,h` (tỉ lệ 0–1) trỏ vào phần nhìn thấy trọn vẹn. Đừng ước lượng bằng mắt khi chưa thử cách này.

Nếu một lớp nằm xen giữa hai phần của cùng một PNG thì để PDF vẽ cả cụm thành một ảnh nền trong suốt; xem mẫu `hero-scene.py`. Các hình chồng nhau trong thiết kế phải đi thành một khối, không cho trượt riêng theo cỡ màn hình.

## 3. Xuất ảnh

```bash
node .claude/skills/new-page/scripts/export-webp.mjs "image/pageN/<lớp>.png" src/assets/<trang>/<tên> 800,1400,2200
```

Bề rộng lớn nhất khoảng gấp đôi kích thước hiển thị trên màn hình 1920. Script tự cắt viền trong suốt, nên so tỉ lệ ảnh xuất ra với khung trong PDF: lệch thì PNG có viền thừa hoặc PDF đã cắt ảnh.

Hình không có PNG riêng: `python .claude/skills/new-page/scripts/read-pdf.py --image <số>`, rồi xuất WebP từ `.visual/pdf/img/`. Logo và hình nền vector thì vẽ lại bằng SVG.

## 4. Viết trang

- Web là một trang dài. Tạo `src/sections/<Tên>Section.tsx` và `.module.css` theo mẫu `ProgramSection` và `.claude/rules/ui.md`, có `id` trùng đường dẫn cũ (vd `dat-ve`), rồi thêm vào `src/pages/HomePage.tsx`.
- Desktop: đặt từng phần bằng `artboard.module.css` với `--x --y --size` lấy từ PDF. Xem `.claude/rules/ui.md`.
- Trong `Header.tsx`, đổi mục menu sang `{ to: '/', hash: '<id>' }`. Trong `src/router.tsx`, thêm `sectionRoute('/duong-dan', '<id>')`.
- Tiêu đề section là `<h2>`; `<h1>` chỉ có ở `HeroSection`. Ảnh dùng `loading="lazy"`.
- Chép nguyên văn chữ trong thiết kế. Chữ nào đọc không chắc thì ghi lại để hỏi, không tự đoán hay bịa thêm nội dung.
- Phần dùng lại ở trang thứ hai mới tách thành component chung.

## 5. Kiểm tra

Dùng skill `visual-check` với `--design .visual/pdf/trang-N.png --section "#<id>"`. Sửa đến khi hình trùng vị trí và ngắt dòng giống thiết kế, rồi chạy `npm run build`.

## 6. Bàn giao

Nói ngắn gọn: khác gì so với thiết kế, phần nào tự quyết (điện thoại, máy tính bảng), và những chỗ cần khách xác nhận.
