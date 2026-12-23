// Tiếng cho hiệu ứng mở trang, tạo bằng Web Audio nên không cần file âm thanh.
// Mốc thời gian (giây) phải khớp HeroIntro.module.css: ba tiếng trống trùng ba vòng dội, tiếng thứ ba là lúc lên đèn.
const BEATS = [
  { at: 0.95, level: 0.6 },
  { at: 1.55, level: 0.75 },
  { at: 2.2, level: 1 },
  { at: 4.55, level: 0.45 },
]

// Câu đàn theo thang năm cung Rê - Mi - Sol - La - Si.
const NOTES = [
  { at: 2.75, pitch: 293.66 },
  { at: 3.0, pitch: 392 },
  { at: 3.25, pitch: 440 },
  { at: 3.6, pitch: 493.88 },
  { at: 3.85, pitch: 440 },
  { at: 4.1, pitch: 392 },
  { at: 4.55, pitch: 587.33 },
]

const LENGTH = 7.5

/** Trống: mặt da rung trầm dần, kèm tiếng dùi chạm rất ngắn. */
function drum(context: BaseAudioContext, output: AudioNode, at: number, level: number) {
  const skin = context.createOscillator()
  const skinGain = context.createGain()
  skin.frequency.setValueAtTime(190, at)
  skin.frequency.exponentialRampToValueAtTime(72, at + 0.16)
  skinGain.gain.setValueAtTime(level, at)
  skinGain.gain.exponentialRampToValueAtTime(0.001, at + 0.75)
  skin.connect(skinGain).connect(output)
  skin.start(at)
  skin.stop(at + 0.8)

  const stick = context.createBufferSource()
  const stickTone = context.createBiquadFilter()
  const stickGain = context.createGain()
  const noise = context.createBuffer(1, context.sampleRate * 0.05, context.sampleRate)
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3
  stick.buffer = noise
  stickTone.type = 'bandpass'
  stickTone.frequency.value = 900
  stickGain.gain.value = level * 0.8
  stick.connect(stickTone).connect(stickGain).connect(output)
  stick.start(at)
}

/** Dây gảy (Karplus-Strong): một đoạn nhiễu lặp lại và mềm dần, nghe gần tiếng đàn nguyệt. */
function pluck(context: BaseAudioContext, output: AudioNode, at: number, pitch: number) {
  const rate = context.sampleRate
  const period = Math.round(rate / pitch)
  const buffer = context.createBuffer(1, rate * 1.4, rate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    samples[i] = i <= period ? Math.random() * 2 - 1 : 0.497 * (samples[i - period] + samples[i - period - 1])
  }
  const string = context.createBufferSource()
  const gain = context.createGain()
  string.buffer = buffer
  gain.gain.setValueAtTime(0.42, at)
  gain.gain.linearRampToValueAtTime(0, at + 1.4)
  string.connect(gain).connect(output)
  string.start(at)
}

/** Xếp lịch cả bài từ thời điểm `start`, bỏ những tiếng đã qua; trả về nút âm lượng tổng. */
export function scheduleSound(context: BaseAudioContext, start: number) {
  const master = context.createGain()
  const limiter = context.createDynamicsCompressor()
  master.gain.value = 0.7
  master.connect(limiter).connect(context.destination)

  // Tiếng vọng: dội lại nhiều lần, mỗi lần nhỏ và đục hơn.
  const echo = context.createDelay(1)
  const echoTone = context.createBiquadFilter()
  const echoGain = context.createGain()
  echo.delayTime.value = 0.32
  echoTone.frequency.value = 1400
  echoGain.gain.value = 0.42
  echo.connect(echoTone).connect(echoGain).connect(echo)
  echoGain.connect(master)

  const mix = context.createGain()
  mix.connect(master)
  mix.connect(echo)
  const isAhead = ({ at }: { at: number }) => start + at >= context.currentTime
  for (const { at, level } of BEATS.filter(isAhead)) drum(context, mix, start + at, level)
  for (const { at, pitch } of NOTES.filter(isAhead)) pluck(context, mix, start + at, pitch)
  return master
}

/** Phát ngay từ giây `offset` của bài; trả về hàm tắt. `onEnd` chỉ được gọi khi phát hết bài. */
export function playSound(context: AudioContext, offset: number, onEnd: () => void) {
  const master = scheduleSound(context, context.currentTime - offset)
  const timer = window.setTimeout(() => {
    master.disconnect()
    onEnd()
  }, (LENGTH - offset) * 1000)
  return () => {
    window.clearTimeout(timer)
    // Nhỏ dần thật nhanh thay vì cắt ngang, tránh tiếng "tách".
    master.gain.setTargetAtTime(0, context.currentTime, 0.04)
    window.setTimeout(() => master.disconnect(), 300)
  }
}
