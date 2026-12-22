// Tải lại trang (F5) thì luôn về đầu trang chủ và chạy lại hiệu ứng mở trang.
// Phải chạy trước khi tạo router: bỏ #phần-đang-xem và bỏ mã trạng thái mà router dùng để nhớ vị trí cuộn cũ.
// Mở đường dẫn có sẵn phần (/#dat-ve) hay bấm nút quay lại của trình duyệt thì không phải tải lại, nên giữ nguyên.
const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]

if (navigation?.type === 'reload') {
  window.history.scrollRestoration = 'manual'
  window.history.replaceState(null, '', window.location.pathname + window.location.search)
}

export {}
