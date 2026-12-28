---
paths:
  - "src/**/*.{tsx,css}"
---

# Giao diện

## Kích thước theo bản thiết kế

- Toạ độ, bề rộng, cỡ chữ trên desktop lấy từ `image/web.pdf` (khổ 1920×1080), không ước lượng bằng mắt.
- **Mỗi section trên desktop phải vừa khít một màn hình (`height: 100svh`), không tràn, và hai biên phải đúng tỉ lệ ảnh gốc** (khách chốt 22/12/2026). Chân trang thấp hơn một màn hình vì trang 6 của PDF chỉ cao 730. Cửa sổ 16:9 thì trùng PDF hoàn toàn.
- **Section mới dùng `src/components/artboard.module.css`**: gắn `board.board` cho section, `board.place` cho từng phần tử, rồi khai báo trong CSS của section:
  - `--x`, `--y`, `--size`: vị trí và bề rộng, chép thẳng từ PDF
  - `--fx`, `--fy`: khi cửa sổ không phải 16:9, phần tử nhận bao nhiêu khoảng dư (0 là bám mép trái/trên, 1 là bám mép phải/dưới). Các phần tử đứng cạnh nhau phải cùng giá trị, nếu không chúng sẽ rời nhau.
  - cỡ chữ: `max(13px, calc(<cỡ PDF> * var(--s)))`
- `AboutSection` làm trước khi có PDF nên dùng đơn vị cũ, rộng 1256 (1 đơn vị = 1,52866 đơn vị PDF): `--w` theo bề rộng, `--u` theo cạnh chật hơn, khai báo ở `src/styles/global.css`.
- Cảnh múa rối trong `HeroSection` là **một ảnh liền, đúng nguyên bố cục PDF** (khách chốt 23/12/2026). Cô múa quạt phải phủ lên vòng vàng trái và vòng hồng, rối đánh trống phủ lên vòng phải. Logo và lời chào đi cùng cảnh. Cửa sổ 16:9 trùng khít thiết kế. Cửa sổ dẹt hơn (trình duyệt thường khoảng 2,1:1): cảnh vẫn **kín bề ngang, không dư nền bên trái** (khách chốt 23/12/2026); bù bằng cách thu gọn header, thu nhẹ logo, và cho cảnh lấn xuống đáy tối thiểu (`--sink`, khoảng 4% ở cửa sổ của khách). Chỉ màn hình siêu rộng (trên 2,17:1) mới nối dài nền hồng bên trái. Khách đã từ chối: cắt đáy nhiều (15%), dư nền bên trái, tách từng hình cho trượt ngang, giữ khối giữa rồi đẩy hai vòng ra hai bên.
- Khách đã từ chối các cách sau, đừng làm lại: thu đều theo chiều cao rồi canh giữa (dư hai biên), phóng đều theo bề rộng (tràn, phải cuộn), để các hình ở trang chủ rời xa nhau.
- `AboutSection` khác thiết kế theo yêu cầu của khách: đoạn "Thông qua ba mạch" thẳng mép phải áp phích Bóng Sắc, cột chữ Bóng Sắc thẳng mép trái áp phích Bóng Thiêng, Bóng Thiêng dời sang phải.
- Khách muốn chữ ngắt dòng y như thiết kế trên desktop: dùng `<Lines of={[...]} />`, mỗi phần tử là một dòng, không để tự xuống dòng. Trình duyệt có thể ép cỡ chữ tối thiểu (máy khách khoảng 16px), nên chừa chỗ cho chữ to hơn dự tính.
- Chữ không bao giờ dưới 13px, kể cả khi thiết kế nhỏ hơn ở cửa sổ đó.
- Ba bố cục, viết mobile trước:
  - mặc định: điện thoại, xếp dọc, dùng px
  - `@media (min-width: 700px)`: máy tính bảng
  - `@media (min-width: 1100px) and (min-aspect-ratio: 5/4)`: desktop, đặt theo toạ độ thiết kế
- Thiết kế chỉ có bản desktop. Trên điện thoại khách đã chọn **xếp dọc, cuộn tự nhiên**: đủ hình, đúng màu, đúng font và cách chồng lớp, chữ đủ to để đọc. Trang chủ và Trailer vừa một màn hình; Hạng mục và Đặt vé được dài hơn. Không thu nhỏ nguyên bản desktop.
- Cụm hình chồng nhau (cảnh múa rối, phần đầu Hạng mục) trên điện thoại vẫn giữ nguyên cách xếp của thiết kế, chỉ phóng to và cắt bớt mép, không tách rời từng hình.

## Hiệu ứng mở trang chủ

- **"Lên đèn"** (khách chốt 23/12/2026): sân khấu tối rồi **sáng dần một mạch** (khách chốt 27/12/2026: không chập chờn, không loé), diễn đúng **hai nhịp** (khách chốt 28/12/2026). **Nhịp 1, từ giây 0**: ba con rối **đen trắng** (cô gảy đàn, cô múa quạt, rối đánh trống; hình khách đưa 27/12/2026, làm tối 25% theo ý khách, không có rối kéo nhị) hiện ra ngay ở tiếng trống đầu, nửa giây là thấy rõ (khách chốt 28/12/2026: không để sân khấu trống rồi mới có hình). **Nhịp 2, giây 3–6**: cùng lên màu và về chỗ, máy quay lùi ra, cảnh trượt vào, logo, lời chào và header hiện dần, xong ở giây 6. Đừng thêm nhịp lẻ cho từng hình. Mỗi lần mở trang đều có.
- **Chuyển động phải êm, đúng chất truyền thống dân tộc** (khách chốt 28/12/2026): đi và dừng từ từ, không nảy mạnh. Chỉ **nhún rất nhẹ (khoảng 2%) theo tiếng trống chính** (`nudge`, khách muốn thêm cùng ngày); không nhún sau 4,67 giây vì sẽ hở mép mảng hồng. Chỉ cho chạy `transform` và `opacity`; không đổi gradient hay `filter: blur` theo từng khung, máy yếu vẽ không kịp sẽ giật.
- **Không để lộ mép cắt của hình** (khách chốt 28/12/2026): mảng hồng bên trái (`.hill`) bị cắt sẵn theo dáng hai cô trong PDF, nên chỉ hiện nhanh tại chỗ khi hai cô đã về che đúng mép, không cho trượt vào; con ngựa (`.horse`) bị cắt theo vòng cung phải (`.arch`), nên hai hình trượt cùng nhau.
- **Màn chờ** (đang cho khách xem thử, 23/12/2026): vào trang là sân khấu tối với nút "Lên đèn" (`.gate` trong `HeroSection.module.css`), bấm đâu trên màn hình cũng được. Trình duyệt chặn tiếng tới khi người xem bấm, nên màn diễn chỉ bắt đầu từ cú bấm này; nhờ vậy luôn có tiếng.
- Góc trái dưới có "Bỏ qua" (ở màn chờ và lúc đang diễn) và nút loa. Loa đang tắt thì bấm vào diễn lại từ đầu có tiếng. Lăn chuột, vuốt hoặc cuộn xuống thì bỏ qua ngay, cả hình và tiếng. Máy giảm chuyển động và link thẳng thì không có màn chờ, không tự phát tiếng.
- Nhạc là file `src/assets/home/intro/music.mp3` (nguồn: `assets.md`), phát bằng `heroSound.ts` theo đồng hồ của hiệu ứng hình. **Hình dàn dựng theo nhạc khách đưa 28/12/2026**: bảng mốc ở đầu `HeroIntro.module.css`, lên màu ở 3,31 giây (`--lights-on` trong `global.css`). Hình xong ở giây 6, nhạc phát nốt tới tiếng gõ kết 8,84 giây. Màn diễn chỉ bắt đầu khi máy âm thanh thật sự chạy (`wakeSound`), nếu không tiếng trễ hơn hình tới 0,4 giây.
- Các hình rời (`HeroIntro.tsx`, ảnh `src/assets/home/intro/`) chỉ có mặt trong lúc chạy; xong thì đổi về cảnh cuối (`.scene` trong `HeroSection`). Vị trí cuối của chúng phải trùng cảnh cuối, nếu không sẽ thấy giật.
- **Rối kéo nhị luôn lắc nhẹ** (±1,3°, khách chốt 28/12/2026), kể cả khi màn mở đã dừng. Vì vậy cảnh cuối là ba lớp: `scene-back-*`, `intro/fiddle-*`, `scene-front-*`. Hai bản rối (màn mở và cảnh cuối) lắc cùng đồng hồ nhờ `rocking.ts`. Máy giảm chuyển động thì đứng yên đúng thiết kế.
- `useHeroIntro` ghi trạng thái vào `<html data-intro="gate | loading | playing">`, xong thì gỡ. Tải lại trang (F5) ở bất kỳ đâu thì về đầu trang và chạy lại hiệu ứng (`src/reloadToTop.ts`, khách chốt 23/12/2026; phải import trước router). Không chạy khi vào thẳng một phần (`/#dat-ve`), khi máy bật giảm chuyển động, hoặc khi ảnh tải quá 3 giây.
- `visual-check` bật giảm chuyển động nên luôn chụp bố cục cuối.

## Trailer

- Khung hồng của trang 4 có hai lớp (đang cho khách xem thử, 27/12/2026): **rạp rối bóng** (`ShadowTheatre`) làm màn chờ, bấm vào khung thì chiếu video, hết phim thì về lại rạp. Trong rạp chỉ có **một hình: cô múa quạt đen trắng** (`image/1-1.png`), đứng bên trái, chân khuất sau mép sân khấu (khách chốt 27/12/2026).
- Nút phát hình tam giác to, ở **chính giữa khung** (khách chốt 27/12/2026), để không ai tưởng rạp rối là video. Ở khung dọc cô múa quạt đứng giữa, đầu nhô lên trên nút.
- Video chỉ tải khi bấm. Cuộn đi thì video tạm dừng, rạp nghỉ. **Đang chiếu thì quanh video chỉ có viền hồng mảnh, đều bốn phía** (`--edge`, khách chốt 27/12/2026; bản có hai mảng hồng hai bên đã bị từ chối): video luôn **thấy trọn, không cắt mép**: trên desktop khung **luôn vừa 16:9, cả lúc chờ lẫn lúc chiếu** (`--film-width`, cao tới gần đáy màn hình, nên khác khung 1311×686 của PDF), vòng hồng và hai con rối dời theo khung. Khung dọc thì chỉ thu lại lúc chiếu. Toàn màn hình thì không có viền. Hai con rối tránh sang bên (desktop) hoặc xuống dưới video (khung dọc).
- `.screen` là container riêng, bên trong đo bằng `cqw`/`cqh` của khung, không dùng `--s` (kể cả qua biến khác như `--edge`).

## Phóng to ảnh

- Ảnh ở Giới thiệu, Hạng mục, Đặt vé dùng `<ZoomImage>` thay cho `<img>` (khách yêu cầu 23/12/2026): trỏ chuột thì nổi rõ lên, bấm thì phóng to kín màn hình. Ảnh trang trí (mặt rối, mảng nền) thì không.
- `ZoomImage` vẫn là đúng một thẻ `<img>`, nhận mọi class của section, nên bố cục không đổi. Hiệu ứng dùng thuộc tính `scale`, đừng dùng `transform` và đừng đổi `z-index` khi trỏ: các hình trong thiết kế chồng nhau có thứ tự.
- `tone` là màu nền khi phóng to, phải trùng nền của section vì ảnh có bóng và viền trong suốt. `full` là bản lớn, xem `assets.md`.
- Ảnh có vùng trong suốt nằm đè lên ảnh khác sẽ chặn chuột của ảnh dưới: cắt vùng trống bằng `clip-path` (như cây đàn ở Hạng mục).
- Ba vé (khách chốt 27/12/2026): phóng to thì hạng vé và **giá hiện một bên** (điện thoại ở dưới), **bấm vào vé thì lật** mặt sau/mặt trước (`otherSide`, `aside`), bấm ra ngoài mới đóng. **Chỉ mặt vé trùng màu nền mới có viền kem** (`edged`, khách chốt 29/12/2026): hiện chỉ có mặt trước VIP 1, các mặt khác không viền.
- Ba khung tròn ở Biểu diễn (khách chốt 27/12/2026): bấm vào thì **vào thẳng từng hình, mỗi hình giữ viền hồng của thiết kế**, bấm tiếp thì sang hình sau, hết ba hình thì quay lại hình 1 (`details`, không có `full`), bấm ra ngoài mới đóng. **Không phóng to hình gộp ba khung** (khách chốt 28/12/2026).
- Hình ghép ở Hoạt động trải nghiệm (28/12/2026) cũng dùng `details`: bấm tiếp thì hiện lần lượt bốn ảnh chụp khách đưa (`image/1.jpg` đến `4.jpg`), giữ nguyên ảnh, không cắt.
- Ba hình ở "Ba lớp Bóng" (khách chốt 28/12/2026): bấm vào thì **chạy ngay chuyển động của hình, cắt từ TVC** (`motion`), **không phóng to ảnh gốc trước** (khách đã từ chối bước đó). Phim tải sẵn khi hình vào tầm nhìn, không tiếng, gần 2 giây, dừng ở khung cuối; bấm vào phim để xem lại, bấm ra ngoài thì mờ đi và đóng. Điện thoại dùng bản `-tall` cắt sát hình, không có chữ. Máy giảm chuyển động, hoặc phim không phát được, thì phóng to ảnh như thường.
- Đóng bằng cách bấm bất kỳ đâu, phím Esc, hoặc cuộn trang. Không khoá cuộn, vì mất thanh cuộn sẽ làm bố cục nhảy.

## Đặt vé

- Khách chốt 23/12/2026: nút "Đặt vé" nằm dưới quạt vé trang 5, canh giữa theo quạt vé (quạt vé nhấc lên 45 đơn vị so với PDF để không vướng nút, tiêu đề cũng canh giữa theo quạt vé, khách chốt 23/12/2026), mở **cửa sổ đè lên trang** (`src/booking/`), ba bước: chọn ngày và số lượng, thông tin và cách thanh toán, kiểm tra rồi chốt. Trang 5 không thêm gì khác ngoài nút này.
- Là **bản mô phỏng**: không gửi đơn, không lưu thông tin, không thu tiền. Khách đã bỏ các câu báo điều này trên giao diện (23/12/2026), đừng thêm lại. Nếu đưa web cho người ngoài dùng thật thì phải nhắc khách. Không thêm số tài khoản hay mã QR giả.
- Bước 3 là **kiểm tra lại đơn**: vẫn quay lại sửa được. Chỉ nút "Hoàn tất đặt vé" ở bước này mới chốt đơn và cấp mã. Chốt rồi thì khoá hết, chỉ còn nút "Đóng"; mở lại là đơn mới (khách chốt 23/12/2026).
- Tên bước ở phía trên bấm được để chuyển thẳng khi đã mở khoá: "Thông tin" cần ít nhất một vé, "Xác nhận" cần thêm thông tin hợp lệ. Bấm tên bước không bao giờ được chốt đơn.
- Hình dáng theo tấm vé trong thiết kế: thân hồng, cuống kem, đường xé và khía ở giữa. Trên điện thoại cuống nằm dưới và luôn hiện.
- Giá, ngày, cách thanh toán và số vé tối đa nằm trong `src/booking/tickets.ts`. Phần Đặt vé trên trang cũng lấy hạng vé từ đây.

## Chữ và màu theo PDF

- PDF ghi mọi độ đậm là "Montserrat-Thin". Độ đậm thật, suy từ bề rộng dòng: tiêu đề 600 (HẠNG MỤC và VỀ CHÚNG TÔI giãn chữ 0.026em), nội dung 400, tiêu đề chân trang 700, nhãn ("Nội dung tham dự:", "Hotline / Zalo:") 600. Mô tả ở Hạng mục dùng Quicksand 400 (`--font-rounded`).
- Đổi từ đường chân chữ trong PDF sang mép trên của dòng CSS: `y = chân − chiều cao dòng / 2 − k × cỡ chữ`, với k = 0,3585 (Montserrat) hoặc 0,375 (Quicksand).
- Màu: `--pink` #ed1a71, `--cream-warm` #fff5eb, `--yellow` #f7e104. Trang 1 dùng nền `--cream`, hơi khác.
- Lời chào trang chủ theo ảnh khách chốt `image/page1/*.jpg` (PDF còn là Lorem ipsum), nhưng **font là Montserrat 400** cỡ 20, không theo font trong ảnh: người thiết kế báo ảnh để sai font (23/12/2026). **Mục thứ ba của menu luôn ghi "Hạng mục"** (khách chốt 23/12/2026), dù ảnh và PDF ghi "NỘI DUNG": phải trùng với tiêu đề của phần đó. Đừng đổi lại theo thiết kế.

## Header

- Đầu trang: header theo **ảnh khách chốt** `image/page1/*.jpg` (23/12/2026), không theo PDF trang 1: bỏ logo Vọng Bóng bên trái, hai logo đơn vị to hơn và dời trái, khung menu dời trái 27 đơn vị. Nằm trong trang, không cố định.
- Giữa trang: thanh gọn nền kem, **ẩn khi cuộn xuống, hiện khi cuộn lên** (khách chốt 23/12/2026; không có trong thiết kế). Bấm menu thì thanh ẩn luôn, để không che đầu phần vừa tới. Đừng đổi thành thanh cố định: mỗi phần vừa khít một màn hình nên sẽ bị che.
- Mục tô hồng là phần đang xem khi cuộn, không theo đường dẫn. Thêm section mới thì thêm vào `NAV_ITEMS` trong `Header.tsx`, đúng thứ tự trên trang.
- Muốn dính theo màn hình thì dùng `position: sticky`, không dùng `fixed`: `#root` là container nên một số trình duyệt cho `fixed` bám theo `#root`.

## Viết component

- CSS Modules cạnh component (`Header.tsx` + `Header.module.css`). Màu và font lấy từ biến trong `global.css`, không viết mã màu trực tiếp.
- Chữ là HTML thật, không để chữ nằm trong ảnh (trừ logo).
- `<img>` phải có `width`, `height`, `alt` tiếng Việt; ảnh lớn có `srcSet` và `sizes`. Ảnh lớn nhất ở màn hình đầu có `fetchPriority="high"`.
- Mỗi trang có đúng một `<h1>`.
- Điều hướng nội bộ dùng `<Link>` của TanStack Router, không dùng `<a href>`.
- Hiệu ứng chuyển động phải tắt khi `prefers-reduced-motion: reduce`.
