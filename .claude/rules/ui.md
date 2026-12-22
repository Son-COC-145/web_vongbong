---
paths:
  - "src/**/*.{tsx,css}"
---

# Giao diện

## Kích thước theo bản thiết kế

- Bản thiết kế rộng 1256 đơn vị. Trên desktop mọi toạ độ, bề rộng, cỡ chữ viết dạng `calc(N * var(--w))`, `--u` hoặc `--s`, với N đo từ bản thiết kế.
- Đơn vị khai báo ở `src/styles/global.css`: `--w` theo bề rộng, `--u` theo cạnh chật hơn, `--s` ở giữa hai mức đó. `HeroSection` dùng `--u` cho chữ, logo, menu và `--s` cho cụm hình.
- **Mỗi section trên desktop phải vừa khít một màn hình (`height: 100svh`), không tràn, và hai biên phải đúng tỉ lệ ảnh gốc** (khách chốt 22/12/2026). Cửa sổ 16:9 thì trùng ảnh gốc hoàn toàn. Cửa sổ dẹt hơn (của khách là 1902x912) thì làm như `AboutSection`:
  - vị trí ngang theo `--w`, nên hai biên và vị trí từng phần giữ đúng tỉ lệ ảnh gốc
  - vị trí dọc theo `--u`
  - cỡ hình và chữ theo `--s`, khai báo lại trong section: lớn hơn `--u` vài phần trăm, bù bằng cách bớt khoảng trống trên dưới
- Khách đã từ chối ba cách sau, đừng làm lại: thu đều theo chiều cao rồi canh giữa (dư hai biên), phóng đều theo bề rộng (tràn, phải cuộn), để hai cụm hình trang chủ rời xa nhau.
- `AboutSection` khác thiết kế theo yêu cầu của khách: đoạn "Thông qua ba mạch" thẳng mép phải áp phích Bóng Sắc, cột chữ Bóng Sắc thẳng mép trái áp phích Bóng Thiêng, Bóng Thiêng dời sang phải.
- Khách muốn chữ ngắt dòng y như thiết kế trên desktop: mỗi dòng là một `<span>`, không để tự xuống dòng. Trình duyệt có thể ép cỡ chữ tối thiểu (máy khách khoảng 16px), nên chừa chỗ cho chữ to hơn dự tính.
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
