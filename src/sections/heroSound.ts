import music from '../assets/home/intro/music.mp3'

// Nhạc mở màn phối từ bản thu đàn tranh, trống, cồng thật (nguồn và giấy phép: .claude/rules/assets.md).
// Các mốc trong file khớp HeroIntro.module.css: trống ở 0,95 và 1,55 giây, đèn bừng ở 2,2 giây (--lights-on),
// các hình về chỗ ở 4,55 giây.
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
