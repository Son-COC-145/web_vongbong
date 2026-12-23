import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { playSound } from './heroSound'

type Intro = {
  heroRef: RefObject<HTMLElement | null>
  playing: boolean
  wasSkipped: () => boolean
  canPlay: boolean
  play: (ready: Promise<unknown>) => void
}

/**
 * Tiếng của hiệu ứng mở trang. Trình duyệt chặn tiếng tới khi người xem chạm vào trang, nên màn diễn chỉ bắt đầu
 * từ một cú bấm (nút "Lên đèn" hoặc nút loa).
 */
export function useHeroSound({ heroRef, playing, wasSkipped, canPlay, play }: Intro) {
  const context = useRef<AudioContext>(null)
  const stop = useRef<() => void>(null)
  const [on, setOn] = useState(false)

  const start = useCallback((offset: number) => {
    if (!context.current || stop.current) return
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
    if (!playing || !context.current) return
    // Lấy giờ của chính hiệu ứng hình: khung hình đầu có thể vẽ chậm gần nửa giây.
    const clock = heroRef.current?.getAnimations({ subtree: true }).find((item) => item instanceof CSSAnimation)
    if (!clock) return
    let active = true
    void Promise.all([clock.ready, context.current.resume()]).then(() => {
      if (active) start(Number(clock.currentTime) / 1000)
    })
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
    const ready = context.current.resume()
    // Máy tắt chuyển động thì không có gì để diễn, phát tiếng ngay.
    if (canPlay) play(ready)
    else void ready.then(() => start(0))
  }, [canPlay, play, silence, start])

  return { on, perform, silence }
}
