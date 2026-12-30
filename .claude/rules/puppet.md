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

- `handWorker.ts` nhận diện tay ở luồng riêng → `handCamera.ts` soi gương → `hands.ts` lọc rung và chia tay trái/phải → `centering.ts` căn theo người chơi → `rig.ts` tính dáng → `show.ts` vẽ lên canvas, không qua React.
- Cả con rối nằm trên **một canvas**. Đừng quay lại cách mỗi mảnh một thẻ `<img>`: khoảng 30 lớp chồng nhau làm Chrome thiếu bộ nhớ đồ hoạ, mất dải hồng và nhấp nháy (khách báo 28/12/2026).
- Đổi con rối: con cũ lặn xuống, con mới nhô lên, chỉ đổi khi hình đã giải mã xong. Đèn nền chuyển dần, không đổi màu tức thì.
- Thử nhấp nháy: mở Chrome với `--force-gpu-mem-available-mb=24` rồi đổi rối liên tục, không được mất mảng nào. Chụp screencast có lúc dừng 250 ms, đó là do công cụ; đo độ mượt thì dùng trace.
- Hình camera không được gửi đi đâu, trang đang hứa điều này với người xem. Mọi file nhận diện nằm trong bản build, không lấy từ CDN.
- Rời trang hoặc bấm "Tắt camera" thì phải tắt hẳn camera (đèn camera tắt).
- Cổng vào thứ hai là kéo bằng chuột hoặc ngón tay, cho máy không có camera hay trình duyệt trong Zalo, Facebook. Hai cách dùng chung `Hands`.
- Vòng sóng lan ra sau con rối theo từng tiếng nhạc (`ripple`). Máy giảm chuyển động thì không có.
- Trình duyệt chỉ cho dùng camera trên https hoặc localhost. Thử trên điện thoại phải dùng bản đã đưa lên mạng.

## Điều khiển

Người dùng thấy bản đầu khó điều khiển nên đã làm lại (28/12/2026), chưa thử với tay thật.

- **Căn tay trước khi múa**: hai tay giữ yên 0,8 giây (một tay 2,2 giây) thì chỗ đó thành tư thế nghỉ, tầm với tính theo cỡ bàn tay. Tay cứ cử động mãi thì sau 4 giây vẫn bắt đầu, đừng bỏ lối thoát này. Nút "Căn lại tay" làm lại từ đầu.
- `Hands` đưa vào rig là **độ lệch khỏi tư thế nghỉ, tính theo chiều cao con rối**, không phải vị trí trên khung hình.
- Thân chỉ đi và nghiêng theo phần hai tay **cùng** đi (`shared`). Kéo một tay thì chỉ tay đó đi. Riêng cô múa quạt vẫn trôi theo một ít, vì lúc nghỉ tay cô đã gần duỗi hết.
- Mất dấu bàn tay thì giữ dáng 0,9 giây rồi mới buông từ từ.
- Hai chấm trên tay rối chỉ chỗ tay người chơi đang kéo tới, chỉ hiện khi dùng camera.
- Lời chỉ dẫn riêng từng con rối (`tip` trong `puppets.ts`) hiện 7 giây mỗi lần bắt đầu hoặc đổi con rối.

## Âm thanh (`sound.ts`)

- Tiếng đi theo động tác, không có nhạc nền: cô múa quạt lướt tay thì đàn tranh ngân (tay cao nốt cao), rối trống vung tay xuống là một tiếng (tay phải "tùng", tay trái "cắc"), rối nhị kéo tay phải là ra lần lượt câu nhạc (`TUNE`), dừng tay thì nhạc dừng, kéo tiếp thì chơi tiếp.
- Tính theo `pose.aims` (chỗ tay nhắm tới), không theo `pose.hands`: khuỷu lật làm bàn tay rung, trống sẽ kêu ba tiếng một nhát.
- Chỉ kêu khi có tay đang điều khiển, im khi đang đổi con rối. `AudioContext` phải tạo trong cú bấm.

- Tiếng nhị là bản thu đàn nhị thật đã lọc cho êm, lặp đoạn giữa để ngân mãi. Người dùng chọn kiểu này trong sáu mẫu nghe thử (mẫu 3, 29/12/2026), sau khi chê bản tổng hợp và bản tay trái đổi nốt là khó nghe: nốt chạy theo độ cao tay thì không thành giai điệu, đừng quay lại.
- Câu nhạc trong `TUNE` là tự đặt, không phải làn điệu có sẵn. Đổi câu nhạc mà có nốt mới thì thêm nốt đó vào `puppet-sounds.py` rồi chạy lại.

## Tay và thân phải liền nhau (khách chê bị rời, 29/12/2026)

- Bắp tay vẽ **trước** thân. Miếng vai `cap-*` lấy nguyên hình của thân, xoay theo bắp tay và chỉ vẽ đè lên phần hình đã có (`atop`), che đường nối. Đừng đưa bắp tay ra sau thân: tay vắt qua người là mất hẳn đoạn vai tới khuỷu.
- `folds`: vạt tay áo cô múa quạt gồm nhiều nếp xoay ở các góc trung gian giữa bắp tay và quạt, lấp chỗ hở khi gập khuỷu.
- `inner` của mỗi tay: bàn tay không bắt chéo quá xa sang bên kia, quá thì ghì lại dần. Chấm chỉ tay và tiếng nhạc vẫn theo đúng tay người chơi.
- Sửa hình hay khớp thì xem lại các dáng khó: hai tay giơ cao, dang ngang, bắt chéo trước bụng, một cao một thấp. Tư thế nghỉ vẫn phải trùng hình gốc.

## Khi thêm con rối

- Khai báo trong `puppets.ts`. Khung ảnh từng khớp nằm trong `parts.json` do `puppet-parts.py` ghi, đừng sửa tay. Toạ độ khớp tính theo điểm ảnh của hình trước khi cắt. Ở tư thế nghỉ hình ghép phải trùng hình gốc.
- Mỗi khớp chừa phần nằm khuất dưới khớp trên, bo tròn quanh tâm xoay, nếu không lúc xoay sẽ hở hoặc lòi góc.
- Đáy hình bị cắt phẳng nên luôn chìm dưới mép sân khấu (`sink`). Tăng độ nhấc hay độ nghiêng thì kiểm tra lại chỗ này.
- Phần treo (khăn, váy, dải buộc đầu, chân, đàn) khai báo ở `hanging`: tự rủ theo trọng lực, không xoay theo tay. Cây vĩ (`bow`) luôn tì lên dây đàn. Trống và chân của rối đánh trống đi theo khớp `ground`, không nghiêng.
- Tay áo rộng dễ che mặt thì bật `freeElbows`. Cô múa quạt không bật.
- Rối kéo nhị hai màu hồng và kem là đúng thiết kế, không có bản nhiều màu; người dùng chốt giữ nguyên (28/12/2026). Vì vậy sân khấu đổi sang nền vàng (`--glow`).
- Thử bằng camera giả của Chrome: `--use-fake-device-for-media-stream --use-file-for-fake-video-capture=<file.mjpeg>`.
