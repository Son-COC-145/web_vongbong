---
paths:
  - "src/**/*.{tsx,css}"
---

# Giao diện

## Kích thước theo bản thiết kế

- Bản thiết kế rộng 1256 đơn vị. Trên desktop mọi toạ độ, bề rộng, cỡ chữ viết dạng `calc(N * var(--u))`, với N đo từ bản thiết kế.
- `--u` khai báo một lần ở `src/styles/global.css` và chỉ phụ thuộc bề rộng (`cqw`). Không thu nhỏ theo chiều cao màn hình: khách đã từ chối cách đó vì làm các cụm hình tách rời nhau. Màn hình dẹt thì cho cuộn.
- Chữ luôn có mức tối thiểu: `max(14px, calc(14.8 * var(--u)))`. Không để dưới 13px.
- Ba bố cục, viết mobile trước:
  - mặc định: điện thoại, xếp dọc, dùng px
  - `@media (min-width: 700px)`: máy tính bảng
  - `@media (min-width: 1100px) and (min-aspect-ratio: 5/4)`: desktop, đặt theo toạ độ thiết kế
- Thiết kế chỉ có bản desktop. Bố cục điện thoại và máy tính bảng là do ta tự quyết, nói rõ điều này khi bàn giao.

## Viết component

- CSS Modules cạnh component (`Header.tsx` + `Header.module.css`). Màu và font lấy từ biến trong `global.css`, không viết mã màu trực tiếp.
- Chữ là HTML thật, không để chữ nằm trong ảnh (trừ logo).
- `<img>` phải có `width`, `height`, `alt` tiếng Việt; ảnh lớn có `srcSet` và `sizes`. Ảnh lớn nhất ở màn hình đầu có `fetchPriority="high"`.
- Mỗi trang có đúng một `<h1>`.
- Điều hướng nội bộ dùng `<Link>` của TanStack Router, không dùng `<a href>`.
- Hiệu ứng chuyển động phải tắt khi `prefers-reduced-motion: reduce`.
