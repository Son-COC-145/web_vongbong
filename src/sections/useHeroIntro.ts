import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

type Phase = 'loading' | 'playing' | 'done'

/** Mạng chậm quá mức này thì bỏ hiệu ứng, hiện thẳng trang. */
const MAX_WAIT = 3000

// Vào thẳng một phần khác (/#dat-ve) hoặc máy đang bật giảm chuyển động thì không chạy.
function firstPhase(): Phase {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return reduced || window.location.hash ? 'done' : 'loading'
}

/** Hiệu ứng mở trang: chờ mọi ảnh sẵn sàng → chạy → trả về ảnh liền của thiết kế. */
export function useHeroIntro() {
  const [phase, setPhase] = useState<Phase>(firstPhase)
  const heroRef = useRef<HTMLElement>(null)

  // Header nằm ngoài section nên nhận trạng thái qua <html data-intro>.
  useLayoutEffect(() => {
    const root = document.documentElement
    if (phase !== 'done') root.dataset.intro = phase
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
    Promise.all(images.map((image) => image.decode())).then(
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

  return { phase, heroRef, finish }
}
