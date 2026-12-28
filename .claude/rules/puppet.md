---
paths:
  - "src/puppet/**"
  - "src/assets/puppet/**"
---

# Trang múa rối `/mua-roi`

## Khách chốt 28/12/2026

- Chỉ ba nhân vật: cô múa quạt, rối đánh trống, rối kéo nhị. **Bỏ cô gảy đàn.** Đã dựng đủ cả ba, đổi được ngay lúc đang múa.
- Giao diện tự dựng theo phong cách sẵn có rồi cho khách duyệt. Lối vào là một nút ở phần Hoạt động, không thêm mục vào menu.
- Nút "Tự tay múa rối" là **nút riêng, nằm ngoài khung trailer** (khách đã từ chối bản gộp trong khung): nút tròn ở lề phải trên desktop, ngay dưới khung trên điện thoại. Đang chiếu trailer vẫn hiện. Âm thanh tự tìm (phải rõ nguồn và giấy phép, ghi vào `assets.md`). Không làm chụp ảnh hay quay clip.

## Cách chạy

- `handWorker.ts` nhận diện tay ở luồng riêng → `handCamera.ts` soi gương → `hands.ts` lọc rung và chia tay trái/phải → `rig.ts` tính dáng → `show.ts` vẽ lên canvas, không qua React.
- Cả con rối nằm trên **một canvas**. Đừng quay lại cách mỗi mảnh một thẻ `<img>`: khoảng 30 lớp chồng nhau làm Chrome thiếu bộ nhớ đồ hoạ, mất dải hồng và nhấp nháy (khách báo 28/12/2026).
- Đổi con rối: con cũ lặn xuống, con mới nhô lên, chỉ đổi khi hình đã giải mã xong. Đèn nền chuyển dần, không đổi màu tức thì.
- Thử nhấp nháy: mở Chrome với `--force-gpu-mem-available-mb=24` rồi đổi rối liên tục, không được mất mảng nào. Chụp screencast có lúc dừng 250 ms, đó là do công cụ; đo độ mượt thì dùng trace.
- Hình camera không được gửi đi đâu, trang đang hứa điều này với người xem. Mọi file nhận diện nằm trong bản build, không lấy từ CDN.
- Rời trang hoặc bấm "Tắt camera" thì phải tắt hẳn camera (đèn camera tắt).
- Cổng vào thứ hai là kéo bằng chuột hoặc ngón tay, cho máy không có camera hay trình duyệt trong Zalo, Facebook. Hai cách dùng chung `Hands`.
- Trình duyệt chỉ cho dùng camera trên https hoặc localhost. Thử trên điện thoại phải dùng bản đã đưa lên mạng.

## Âm thanh (`sound.ts`)

- Tiếng đi theo động tác, không có nhạc nền: cô múa quạt lướt tay thì đàn tranh ngân (tay cao nốt cao), rối trống vung tay xuống là một tiếng (tay phải "tùng", tay trái "cắc"), rối nhị kéo tay phải thì có tiếng, tay trái cao thấp đổi nốt. Đàn tranh và nhị cùng một thang năm cung.
- Tính theo `pose.aims` (chỗ tay nhắm tới), không theo `pose.hands`: khuỷu lật làm bàn tay rung, trống sẽ kêu ba tiếng một nhát.
- Chỉ kêu khi có tay đang điều khiển, im khi đang đổi con rối. `AudioContext` phải tạo trong cú bấm.

## Khi thêm con rối

- Khai báo trong `puppets.ts`. Khung ảnh từng khớp nằm trong `parts.json` do `puppet-parts.py` ghi, đừng sửa tay. Toạ độ khớp tính theo điểm ảnh của hình trước khi cắt. Ở tư thế nghỉ hình ghép phải trùng hình gốc.
- Mỗi khớp chừa phần nằm khuất dưới khớp trên, bo tròn quanh tâm xoay, nếu không lúc xoay sẽ hở hoặc lòi góc.
- Đáy hình bị cắt phẳng nên luôn chìm dưới mép sân khấu (`sink`). Tăng độ nhấc hay độ nghiêng thì kiểm tra lại chỗ này.
- Phần treo (khăn, váy, dải buộc đầu, chân, đàn) khai báo ở `hanging`: tự rủ theo trọng lực, không xoay theo tay. Cây vĩ (`bow`) luôn tì lên dây đàn. Trống và chân của rối đánh trống đi theo khớp `ground`, không nghiêng.
- Tay áo rộng dễ che mặt thì bật `freeElbows`. Cô múa quạt không bật, khách đã duyệt cảm giác điều khiển hiện tại (28/12/2026).
- Rối kéo nhị màu kem nên sân khấu đổi sang nền vàng (`--glow`).
- Thử bằng camera giả của Chrome: `--use-fake-device-for-media-stream --use-file-for-fake-video-capture=<file.mjpeg>`.
