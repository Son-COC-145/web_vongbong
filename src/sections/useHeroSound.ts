import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { playSound } from './heroSound'

type Intro = {
  heroRef: RefObject<HTMLElement | null>
  playing: boolean
  wasSkipped: () => boolean
  canReplay: boolean
  replay: () => void
}

/**
 * Tiếng của hiệu ứng mở trang, mặc định bật. Trình duyệt có thể chặn tiếng tới khi người xem chạm vào trang;
 * khi đó lần bấm chuột, chạm hoặc nhấn phím đầu tiên lúc đang diễn sẽ mở tiếng, vào đúng đoạn hình đang chạy.
 */
export function useHeroSound({ heroRef, playing, wasSkipped, canReplay, replay }: Intro) {
  const context = useRef<AudioContext>(null)
  const muted = useRef(false)
  const stop = useRef<() => void>(null)
  // Chỉ là true khi tiếng thật sự đang phát, nên hình cái loa không báo sai lúc bị chặn.
  const [on, setOn] = useState(false)

  const start = useCallback((offset: number) => {
    if (!context.current || muted.current || stop.current) return
    stop.current = playSound(context.current, offset, () => {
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

  useEffect(() => {
    if (!playing || muted.current) return
    // Lấy giờ của chính hiệu ứng hình: lần đầu mở trang, khung hình đầu có thể vẽ chậm gần nửa giây.
    const clock = heroRef.current?.getAnimations({ subtree: true }).find((item) => item instanceof CSSAnimation)
    if (!clock) return
    const audio = (context.current ??= new AudioContext())
    let active = true
    const begin = async () => {
      await clock.ready
      if (active) start(Number(clock.currentTime) / 1000)
    }
    const unlock = (event: Event) => {
      // Nút và liên kết có việc riêng: nút loa tự diễn lại từ đầu, "Bỏ qua" thì không được bật tiếng.
      if (event.target instanceof Element && event.target.closest('a, button')) return
      void audio.resume().then(begin)
    }
    void audio.resume().then(begin)

    // Chuột mở tiếng được từ lúc nhấn xuống, còn cảm ứng phải tới lúc nhấc tay.
    const gestures = ['pointerdown', 'pointerup', 'keydown']
    for (const name of gestures) window.addEventListener(name, unlock)
    return () => {
      active = false
      for (const name of gestures) window.removeEventListener(name, unlock)
      if (wasSkipped()) silence()
    }
  }, [heroRef, playing, wasSkipped, start, silence])

  useEffect(() => () => stop.current?.(), [])

  const toggle = useCallback(() => {
    muted.current = on
    silence()
    if (on) return
    context.current ??= new AudioContext()
    const ready = context.current.resume()
    // Máy tắt chuyển động thì không có gì để diễn lại, phát tiếng ngay.
    if (canReplay) replay()
    else void ready.then(() => start(0))
  }, [on, canReplay, replay, silence, start])

  return { on, toggle }
}
