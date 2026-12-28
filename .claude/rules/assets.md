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
- `src/assets/home/scene-back-*.webp`, `scene-front-*.webp` (cảnh múa rối, rối kéo nhị nằm giữa hai lớp) tạo bằng `.claude/skills/new-page/scripts/hero-scene.py`, không ghép tay từ PNG hay ảnh nhúng: PDF trộn màu CMYK và có khung cắt, ghép lại sẽ sai màu vòng vàng và lộ phần ngựa bị che. Phần nền hồng 700 đơn vị bên trái là vẽ thêm, không có trong PDF. Script cũng xuất các lớp rời `home/intro/*-{small,large}.webp` cho hiệu ứng mở trang và in ra toạ độ để chép vào `HeroIntro.module.css`.
- `src/assets/about/motion/{nghe,sac,thieng}{,-tall}.mp4`: chuyển động của ba hình "Ba lớp Bóng", cắt từ TVC bằng `.claude/skills/new-page/scripts/tvc-figures.py`. Script chỉnh nền TVC về đúng `--cream-warm`.
- Hai logo đơn vị được tách nền từ `web 3.png`.
- Bản lớn để phóng to nằm ở `src/assets/<trang>/full/`, tạo bằng `.claude/skills/new-page/scripts/export-full.py`. Phải cùng khung cắt với ảnh nhỏ (script tự so và in độ lệch), nếu không lúc phóng to hình sẽ giật. Ba vé được xoay đứng để đọc được chữ.
- `src/assets/home/intro/music.mp3`: nhạc mở màn, là 8,9 giây đầu (khách chọn) của `image/v14044g50000d5vbhevog65obpe2h88g.mp3` khách đưa 28/12/2026, cắt bằng `.claude/skills/new-page/scripts/intro-music.py`. **Chưa rõ tên bài và bản quyền**, cần hỏi khách. Bản trước, "Bừng sáng", tự phối từ tiếng của [VCSL](https://github.com/sgossner/VCSL) (giấy phép CC0), còn trong git ở commit `6a71284` nếu cần dùng lại.
- `program/full/performance-{puppets,musicians,dancers}.webp`: từng khung tròn kèm viền hồng, tách từ `image/page3/W32.png` bằng `.claude/skills/new-page/scripts/performance-photos.py`. Ảnh gốc là hình ghép sẵn, các khung che nhau: viền ghép từ nửa trái khung 1 và nửa phải khung 3 (cùng một kiểu viền); hai hình sau lấy phần tròn lớn nhất còn thấy trọn rồi phóng cho đầy khung. Khách gửi ba ảnh gốc thì đặt vào giữa viền này.
- `program/full/workshop-{embroidery,stone,stage,paintings}-1600.webp`: từ `image/1.jpg` đến `4.jpg` khách đưa 28/12/2026, xuất bằng `export-webp.mjs`.
- `src/assets/puppet/<tên>/*.webp`: các khớp của con rối cho trang `/mua-roi`, cắt bằng `.claude/skills/new-page/scripts/puppet-parts.py` (cô múa quạt từ `home/intro/fan-large.webp`, hai con kia vẽ lại từ PDF ở cỡ gấp đôi); `*-shadow.webp` là bóng lệch màu của từng khớp. Khung từng khớp được script ghi vào `src/puppet/parts.json`.
- `src/assets/puppet/hand-landmarker.task`: bộ nhận diện bàn tay của Google MediaPipe (float16, bản 1), tải từ `storage.googleapis.com/mediapipe-models/hand_landmarker/`.
- `src/assets/puppet/sound/*.mp3`: tiếng trống và đàn tranh của trang `/mua-roi`, làm từ [VCSL](https://github.com/sgossner/VCSL) (giấy phép CC0, không phải ghi nguồn) bằng `.claude/skills/new-page/scripts/puppet-sounds.py`. Tiếng nhị tổng hợp bằng mã trong `src/puppet/sound.ts`, không dùng bản thu nào. Muốn tiếng nhị thật: bộ [Chinese Erhu Sample Pack](https://remix.berklee.edu/bisa-chinese-erhu/) của Berklee (CC BY, phải ghi tên Yu Chun Chan, Josefina Ugarte, Asher Deverna), trang này chặn tải tự động nên phải tải bằng tay.
- Video trailer: bản mới nhất khách đưa 29/12/2026 là `image/TVC ĐATN.mp4` (4K, 30 hình/giây, 83 MB, không đưa vào git). Hình trùng từng khung với bản cũ `image/00_MASTER_TVC_*.mp4` (1080p, 60 hình/giây), chỉ khác tiếng. Bản dùng trên web là `src/assets/trailer/trailer-1080.mp4` và `trailer-720.mp4` cho điện thoại, nén bằng ffmpeg: `-vf "trim=end_frame=900,tpad=stop_mode=clone:stop=13,scale=1920:1080:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -crf 22 -g 60 -c:a aac -b:a 160k -movflags +faststart`, kèm nhãn màu bt709. Phần `trim`/`tpad` giữ khung logo cuối thay cho 13 khung đen ở đuôi file gốc.
- Hai bản TVC cùng màu, nhưng file cũ không ghi hệ màu: đọc bằng ffmpeg phải thêm `scale=in_color_matrix=bt709`, nếu không màu hồng bị lệch. `tvc-figures.py` vẫn cắt từ bản cũ vì có 60 hình/giây, mượt hơn.
- Hình đen trắng khách đưa 27/12/2026: `image/1-1`, `1-3`, `1-4.png` cho màn "Lên đèn" (`home/intro/*-mono-*.webp`), tạo bằng `.claude/skills/new-page/scripts/export-mono.py`; Trailer dùng lại `fan-mono-large.webp`. Khách đã bỏ `1-2.png` và `4-1..4-3.png`. Bản đen trắng phải trùng khít bản màu cùng tên (script in ra độ trùng), nếu không lúc lên đèn hình sẽ giật. Xuất lại lớp màu thì chạy lại script này.
- Mặt trước ba vé (`tickets/full/ticket-*-front.webp`) dựng từ quạt vé `106.png` bằng `.claude/skills/new-page/scripts/ticket-fronts.py`: phần VB và VIP 2 bị che được ghép lại từ mặt sau và tấm VIP 1. Khi có file mặt trước gốc của khách thì thay vào.
