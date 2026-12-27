import music from '../assets/home/intro/music.mp3'

// Nhạc mở màn cắt từ bài khách đưa (.claude/rules/assets.md). Các mốc tiếng trống ghi ở đầu HeroIntro.module.css;
// phách mạnh ở 3,31 giây, đúng lúc lên màu (--lights-on). Hình xong ở 6 giây, nhạc phát nốt tới tiếng gõ kết 8,84 giây.
let loading: Promise<AudioBuffer> | undefined

/** Tải và giải mã nhạc, chỉ một lần. Gọi trước khi cần để lúc bấm là có tiếng ngay. */
export function loadSound() {
  loading ??= fetch(music)
    .then((response) => response.arrayBuffer())
    // Giải mã bằng máy âm thanh ngoại tuyến vì lúc này người xem chưa bấm, chưa được mở máy thật.
    .then((data) => new OfflineAudioContext(2, 1, 44100).decodeAudioData(data))
  // Mạng lỗi thì lần bấm sau tải lại.
  loading.catch(() => {
    loading = undefined
  })
  return loading
}

/** Mở máy âm thanh và chờ tới khi nó thật sự chạy. Trình duyệt báo "running" sớm hơn loa 0,2–0,4 giây;
    không chờ thì tiếng trống luôn trễ hơn hình. */
export async function wakeSound(context: AudioContext) {
  await context.resume()
  const deadline = performance.now() + 2000
  while (context.currentTime === 0 && performance.now() < deadline) {
    await new Promise((resolve) => window.setTimeout(resolve, 10))
  }
}

/** Phát ngay từ giây `offset` của bài; trả về hàm tắt. `onEnd` được gọi khi phát hết bài. */
export function playSound(context: AudioContext, buffer: AudioBuffer, offset: number, onEnd: () => void) {
  const source = context.createBufferSource()
  const volume = context.createGain()
  source.buffer = buffer
  source.connect(volume).connect(context.destination)
  source.onended = onEnd
  source.start(0, offset)
  return () => {
    source.onended = null
    // Nhỏ dần thật nhanh thay vì cắt ngang, tránh tiếng "tách".
    volume.gain.setTargetAtTime(0, context.currentTime, 0.04)
    source.stop(context.currentTime + 0.3)
  }
}
