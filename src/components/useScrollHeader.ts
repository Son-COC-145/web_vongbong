import { useRouter } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'

/** Cuộn ít hơn chừng này px thì coi là rung tay, không đổi trạng thái. */
const MIN_DELTA = 8

/** Phần đang xem: phần cuối cùng đã qua giữa màn hình. '' là đầu trang, null là trang không có các phần. */
function findCurrent(ids: readonly string[], atBottom: boolean) {
  const sections = ids.map((id) => document.getElementById(id)).filter((element) => element !== null)
  if (sections.length === 0) return null
  if (atBottom) return sections[sections.length - 1].id
  return sections.findLast((element) => element.getBoundingClientRect().top <= window.innerHeight / 2)?.id ?? ''
}

/** Thanh menu gọn: ẩn khi cuộn xuống, hiện khi cuộn lên, kèm phần đang xem. */
export function useScrollHeader(ids: readonly string[]) {
  const router = useRouter()
  const [visible, setVisible] = useState(false)
  const [current, setCurrent] = useState<string | null>('')
  const startJump = useRef(() => {})

  useEffect(() => {
    let last = window.scrollY
    let holdTimer: number | undefined

    // Bấm menu cũng làm trang cuộn lên; giữ thanh ẩn đến khi cuộn xong để không che đầu phần vừa tới.
    const hold = (ms: number) => {
      window.clearTimeout(holdTimer)
      holdTimer = window.setTimeout(() => {
        holdTimer = undefined
        last = window.scrollY
      }, ms)
    }

    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      // Safari nảy trang ở hai đầu, scrollY có thể vượt giới hạn.
      const y = Math.min(Math.max(window.scrollY, 0), max)
      setCurrent(findCurrent(ids, max > 0 && y >= max - 2))

      if (holdTimer !== undefined) {
        hold(150)
      } else if (y <= window.innerHeight * 0.1) {
        // Header của thiết kế đã hiện ra ở đầu trang.
        setVisible(false)
        last = y
      } else if (Math.abs(y - last) >= MIN_DELTA) {
        setVisible(y < last)
        last = y
      }
    }

    startJump.current = () => {
      setVisible(false)
      hold(500)
    }
    const offNavigate = router.subscribe('onBeforeNavigate', () => startJump.current())
    const offRendered = router.subscribe('onRendered', update)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    update()

    return () => {
      window.clearTimeout(holdTimer)
      offNavigate()
      offRendered()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [ids, router])

  // Đường dẫn đã ở đúng mục thì router khôi phục vị trí cũ thay vì cuộn về đầu mục, nên phải tự cuộn.
  const onNavigate = useCallback((event: MouseEvent, id: string) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    if (window.location.pathname !== '/' || window.location.hash.slice(1) !== id) return
    event.preventDefault()
    startJump.current()
    if (id) document.getElementById(id)?.scrollIntoView()
    else window.scrollTo({ top: 0 })
  }, [])

  return { visible, current, onNavigate }
}
