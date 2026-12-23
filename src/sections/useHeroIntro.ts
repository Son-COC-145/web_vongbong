import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

/** gate: màn chờ có nút "Lên đèn" · loading: đã bấm, chờ ảnh và máy âm thanh · playing: đang diễn */
type Phase = 'gate' | 'loading' | 'playing' | 'done'

/** Mạng chậm quá mức này thì bỏ hiệu ứng, hiện thẳng trang. */
const MAX_WAIT = 3000
/** Máy âm thanh khởi động chậm quá mức này thì diễn luôn, tiếng vào sau. */
const MAX_SOUND_WAIT = 1200

const isReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Vào thẳng một phần khác (/#dat-ve) hoặc máy đang bật giảm chuyển động thì không chạy.
const firstPhase = (): Phase => (isReduced() || window.location.hash ? 'done' : 'gate')

const SCROLL_KEYS = ['Escape', 'ArrowDown', 'PageDown', 'End']

/** Hiệu ứng mở trang: bấm "Lên đèn" → chờ mọi ảnh sẵn sàng → diễn → trả về ảnh liền của thiết kế. */
export function useHeroIntro() {
  const [phase, setPhase] = useState<Phase>(firstPhase)
  // Người xem bỏ ngang (khác với diễn hết), để tiếng biết mà dừng theo.
  const skipped = useRef(false)
  const wasSkipped = useCallback(() => skipped.current, [])
  const sound = useRef<Promise<unknown>>(null)
  const heroRef = useRef<HTMLElement>(null)

  // Header nằm ngoài section nên nhận trạng thái qua <html data-intro>.
  useLayoutEffect(() => {
    const root = document.documentElement
    if (phase !== 'done') root.dataset.intro = phase
    // Diễn lại khi đang diễn dở: buộc trình duyệt bỏ hiệu ứng cũ trước khi chạy lại từ đầu.
    if (phase === 'loading') void root.offsetWidth
    return () => {
      delete root.dataset.intro
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'loading') return
    let active = true
    const go = (next: Phase) => {
      if (active) setPhase(next)
    }
    const images = [...(heroRef.current?.querySelectorAll('img') ?? [])]
    const soundWait = new Promise((resolve) => window.setTimeout(resolve, MAX_SOUND_WAIT))
    Promise.all([Promise.race([sound.current, soundWait]), ...images.map((image) => image.decode())]).then(
      () => go('playing'),
      () => go('done'),
    )
    const timer = window.setTimeout(() => go('done'), MAX_WAIT)
    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [phase])

  const finish = useCallback(() => setPhase('done'), [])
  const skip = useCallback(() => {
    skipped.current = true
    setPhase('done')
  }, [])

  // Người xem muốn cuộn xuống thì thôi, không bắt chờ.
  useEffect(() => {
    if (phase === 'done') return
    const onKeyDown = (event: KeyboardEvent) => {
      if (SCROLL_KEYS.includes(event.key)) skip()
    }
    const onScroll = () => {
      if (window.scrollY > 40) skip()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('wheel', skip, { passive: true })
    window.addEventListener('touchmove', skip, { passive: true })
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('wheel', skip)
      window.removeEventListener('touchmove', skip)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [phase, skip])

  /** Diễn từ đầu, chờ `ready` của máy âm thanh. */
  const play = useCallback((ready: Promise<unknown>) => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    skipped.current = false
    sound.current = ready
    setPhase('loading')
  }, [])

  return { phase, wasSkipped, heroRef, finish, skip, play, canPlay: !isReduced() }
}
