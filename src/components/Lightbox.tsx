import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import styles from './Lightbox.module.css'

export type LightboxTone = 'cream' | 'pink'

type LightboxProps = {
  thumb: RefObject<HTMLImageElement | null>
  src: string
  alt: string
  ratio: number
  tone: LightboxTone
  turned: boolean
  onClose: () => void
}

const TIMING = { duration: 420, easing: 'cubic-bezier(0.2, 0.75, 0.2, 1)', fill: 'both' } as const

/** Cuộn trang quá chừng này px thì tự đóng. */
const SCROLL_TO_CLOSE = 40

/** Phép biến đổi đưa ảnh lớn về đúng chỗ của ảnh nhỏ trên trang. */
function placeOnThumb(image: HTMLElement, thumb: HTMLElement, turned: boolean) {
  const from = thumb.getBoundingClientRect()
  const to = image.getBoundingClientRect()
  const x = from.left + from.width / 2 - to.left - to.width / 2
  const y = from.top + from.height / 2 - to.top - to.height / 2
  const [width, height] = turned ? [to.height, to.width] : [to.width, to.height]
  const scale = Math.min(from.width / width, from.height / height)
  return `translate(${x}px, ${y}px) rotate(${turned ? 90 : 0}deg) scale(${scale})`
}

/** Ảnh phóng to kín màn hình. Đóng bằng cách bấm bất kỳ đâu, phím Esc hoặc cuộn trang. */
export function Lightbox({ thumb, src, alt, ratio, tone, turned, onClose }: LightboxProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const shade = useRef<HTMLDivElement>(null)
  const image = useRef<HTMLImageElement>(null)
  const closing = useRef(false)
  const [loaded, setLoaded] = useState(false)

  // Trả về false khi máy đang tắt hiệu ứng chuyển động.
  const play = useCallback(
    (direction: PlaybackDirection) => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      if (!image.current || !thumb.current) return
      image.current.getAnimations().forEach((animation) => animation.cancel())
      const start = placeOnThumb(image.current, thumb.current, turned)
      shade.current?.animate({ opacity: [0, 1] }, { ...TIMING, direction })
      return image.current.animate({ transform: [start, 'none'] }, { ...TIMING, direction })
    },
    [thumb, turned],
  )

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    const animation = play('reverse')
    if (animation) animation.onfinish = onClose
    else onClose()
  }, [onClose, play])

  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    play('normal')
    return () => element?.close()
  }, [play])

  useEffect(() => {
    const start = window.scrollY
    const onScroll = () => {
      if (Math.abs(window.scrollY - start) > SCROLL_TO_CLOSE) close()
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [close])

  // Trong lúc bản lớn đang tải thì hiện tạm ảnh nhỏ.
  const placeholder = loaded || turned ? undefined : `center / contain no-repeat url("${thumb.current?.currentSrc}")`

  return (
    <dialog
      ref={dialog}
      className={`${styles.lightbox} ${styles[tone]}`}
      aria-label={alt}
      onClick={close}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      // Trình duyệt có thể tự đóng khi bấm Esc liên tiếp.
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
    >
      <div ref={shade} className={styles.shade} />
      <img
        ref={image}
        className={styles.image}
        src={src}
        alt={alt}
        style={{ '--ratio': ratio, background: placeholder } as CSSProperties}
        onLoad={() => setLoaded(true)}
      />
      <button type="button" className={styles.close} aria-label="Đóng ảnh">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
    </dialog>
  )
}
