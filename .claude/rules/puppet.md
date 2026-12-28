---
paths:
  - "src/puppet/**"
  - "src/assets/puppet/**"
---

# Trang múa rối `/mua-roi`

## Khách chốt 28/12/2026

- Chỉ ba nhân vật: cô múa quạt, rối đánh trống, rối kéo nhị. **Bỏ cô gảy đàn.** Mới làm xong cô múa quạt.
- Giao diện tự dựng theo phong cách sẵn có rồi cho khách duyệt. Lối vào là một nút ở phần Hoạt động, không thêm mục vào menu.
- Âm thanh tự tìm (phải rõ nguồn và giấy phép, ghi vào `assets.md`). Không làm chụp ảnh hay quay clip.

## Cách chạy

- `handWorker.ts` nhận diện tay ở luồng riêng → `handCamera.ts` soi gương → `hands.ts` lọc rung và chia tay trái/phải → `rig.ts` tính dáng → `PuppetFigure.tsx` ghi thẳng `transform` vào ảnh, không qua React.
- Hình camera không được gửi đi đâu, trang đang hứa điều này với người xem. Mọi file nhận diện nằm trong bản build, không lấy từ CDN.
- Rời trang hoặc bấm "Tắt camera" thì phải tắt hẳn camera (đèn camera tắt).
- Cổng vào thứ hai là kéo bằng chuột hoặc ngón tay, cho máy không có camera hay trình duyệt trong Zalo, Facebook. Hai cách dùng chung `Hands`.
- Trình duyệt chỉ cho dùng camera trên https hoặc localhost. Thử trên điện thoại phải dùng bản đã đưa lên mạng.

## Khi thêm con rối

- Toạ độ khớp tính theo điểm ảnh của `home/intro/<tên>-large.webp`. Ở tư thế nghỉ hình ghép phải trùng hình gốc.
- Mỗi khớp chừa phần nằm khuất dưới khớp trên, bo tròn quanh tâm xoay, nếu không lúc xoay sẽ hở hoặc lòi góc.
- Đáy hình bị cắt phẳng nên luôn chìm dưới mép sân khấu (`SINK`). Tăng độ nhấc hay độ nghiêng thì kiểm tra lại chỗ này.
- Thử bằng camera giả của Chrome: `--use-fake-device-for-media-stream --use-file-for-fake-video-capture=<file.mjpeg>`.
