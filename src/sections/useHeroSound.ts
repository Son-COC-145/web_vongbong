import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { loadSound, playSound, wakeSound } from './heroSound'

type Intro = {
  heroRef: RefObject<HTMLElement | null>
  /** Đang ở màn chờ */
  waiting: boolean
  playing: boolean
  wasSkipped: () => boolean
  canPlay: boolean
  play: (ready: Promise<unknown>) => void
}

/**
 * Tiếng của hiệu ứng mở trang. Trình duyệt chặn tiếng tới khi người xem chạm vào trang, nên màn diễn chỉ bắt đầu
 * từ một cú bấm (nút "Lên đèn" hoặc nút loa).
 */
export function useHeroSound({ heroRef, waiting, playing, wasSkipped, canPlay, play }: Intro) {
  const context = useRef<AudioContext>(null)
  const stop = useRef<() => void>(null)
  const [on, setOn] = useState(false)

  const start = useCallback((buffer: AudioBuffer, offset: number) => {
    if (!context.current || stop.current) return
    stop.current = playSound(context.current, buffer, offset, () => {
      stop.current = null
      setOn(false)
    })
    setOn(true)
  }, [])

  const silence = useCallback(() => {
    stop.current?.()
    stop.current = null
    setOn(false)
  }, [])

  // Tải nhạc sẵn trong lúc người xem còn ở màn chờ. Lỗi thì bỏ qua, màn diễn vẫn chạy không tiếng.
  useEffect(() => {
    if (waiting) loadSound().catch(() => {})
  }, [waiting])

  useEffect(() => {
    const audio = context.current
    if (!playing || !audio) return
    // Lấy giờ của chính hiệu ứng hình: khung hình đầu có thể vẽ chậm gần nửa giây.
    const clock = heroRef.current?.getAnimations({ subtree: true }).find((item) => item instanceof CSSAnimation)
    if (!clock) return
    let active = true
    Promise.all([loadSound(), clock.ready, wakeSound(audio)])
      .then(([buffer]) => {
        // currentTime chỉ đổi theo từng khung hình nên tính từ startTime; cộng độ trễ của loa (tai nghe không dây).
        const shown = (performance.now() - Number(clock.startTime)) / 1000
        if (active) start(buffer, shown + (audio.outputLatency || 0))
      })
      .catch(() => {})
    return () => {
      active = false
      if (wasSkipped()) silence()
    }
  }, [heroRef, playing, wasSkipped, start, silence])

  useEffect(() => () => stop.current?.(), [])

  /** Diễn từ đầu, có tiếng. Phải gọi ngay trong cú bấm của người xem. */
  const perform = useCallback(() => {
    silence()
    context.current ??= new AudioContext()
    const ready = Promise.all([loadSound(), wakeSound(context.current)])
    // Máy tắt chuyển động thì không có gì để diễn, phát tiếng ngay.
    if (canPlay) play(ready.catch(() => {}))
    else ready.then(([buffer]) => start(buffer, 0)).catch(() => {})
  }, [canPlay, play, silence, start])

  return { on, perform, silence }
}
