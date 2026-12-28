import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'
import styles from './Lightbox.module.css'
import { isReduced, pickClip, type LightboxMotion } from './motionClip'

export type LightboxTone = 'cream' | 'pink'

/** Mặt còn lại của vé. `edged`: thêm viền kem vì mặt này trùng màu nền phóng to. */
export type LightboxOtherSide = { src: string; alt: string; edged?: boolean }

export type LightboxDetail = { src: string; alt: string; ratio: number }

type LightboxProps = {
  thumb: RefObject<HTMLImageElement | null>
  /** Không có thì chỉ xem các hình trong `details`. */
  src?: string
  alt: string
  ratio: number
  tone: LightboxTone
  turned: boolean
  otherSide?: LightboxOtherSide
  aside?: ReactNode
  details?: LightboxDetail[]
  motion?: LightboxMotion
  onClose: () => void
}

const TIMING = { duration: 420, easing: 'cubic-bezier(0.2, 0.75, 0.2, 1)', fill: 'both' } as const

/** Đoạn phim không bay ra từ ảnh nhỏ: nền phủ lên thật nhanh, phim chạy ngay. */
const CLIP_TIMING = { duration: 220, easing: 'ease-out', fill: 'both' } as const

/** Xem lại: phim mờ đi chừng này ms rồi chạy lại từ đầu; khớp transition của .motion video. */
const REPLAY_FADE = 200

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

/** Ảnh phóng to kín màn hình. Đóng bằng cách bấm bất kỳ đâu, phím Esc hoặc cuộn trang.
    Có `otherSide` thì bấm vào ảnh là lật mặt, có `details` thì bấm vào ảnh là xem lần lượt từng hình;
    có `motion` thì không phóng to ảnh mà chạy ngay đoạn phim của hình, bấm vào phim để xem lại.
    Ba trường hợp này bấm ra ngoài mới đóng. */
export function Lightbox({ thumb, src, alt, ratio, tone, turned, otherSide, aside, details, motion: clips, onClose }: LightboxProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const shade = useRef<HTMLDivElement>(null)
  const image = useRef<HTMLDivElement>(null)
  const note = useRef<HTMLDivElement>(null)
  const film = useRef<HTMLVideoElement>(null)
  const replayTimer = useRef(0)
  const [rolling, setRolling] = useState(true)
  // Phim không chạy được thì bỏ đi, còn lại là phóng to hình như thường
  const [motion, setMotion] = useState(() => pickClip(clips))
  const [flipped, setFlipped] = useState(false)
  // 0 là ảnh chung (nếu có), từ 1 trở đi là từng hình trong `details`
  const firstStep = src ? 0 : 1
  const [step, setStep] = useState(firstStep)
  const closing = useRef(false)
  const [loaded, setLoaded] = useState(false)

  // Trả về false khi máy đang tắt hiệu ứng chuyển động.
  const play = useCallback(
    (direction: PlaybackDirection) => {
      if (isReduced()) return
      if (!image.current || !thumb.current) return
      image.current.getAnimations().forEach((animation) => animation.cancel())
      // Cả cửa sổ hiện lên cùng một lớp; nền và phim mờ riêng nhau thì sẽ thoáng thấy mép khung phim
      if (motion) return dialog.current?.animate({ opacity: [0, 1] }, { ...CLIP_TIMING, direction })
      dialog.current?.getAnimations().forEach((animation) => animation.cancel())
      const timing = { ...TIMING, direction }
      shade.current?.animate({ opacity: [0, 1] }, timing)
      note.current?.animate({ opacity: [0, 1] }, timing)
      return image.current.animate({ transform: [placeOnThumb(image.current, thumb.current, turned), 'none'] }, timing)
    },
    [thumb, turned, motion],
  )

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    if (src) setStep(0)
    window.clearTimeout(replayTimer.current)
    const animation = play('reverse')
    if (animation) animation.onfinish = onClose
    else onClose()
  }, [onClose, play, src])

  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    play('normal')
    return () => element?.close()
  }, [play])

  const roll = useCallback(() => {
    film.current?.play().catch((error: DOMException) => {
      // AbortError: cửa sổ đóng khi phim chưa kịp chạy
      if (error.name !== 'AbortError') setMotion(undefined)
    })
  }, [])

  useEffect(() => {
    roll()
    return () => window.clearTimeout(replayTimer.current)
  }, [roll])

  const replay = () => {
    setRolling(false)
    window.clearTimeout(replayTimer.current)
    replayTimer.current = window.setTimeout(() => {
      if (!film.current) return
      film.current.currentTime = 0
      roll()
    }, REPLAY_FADE)
  }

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

  const whole = <img src={src} alt={alt} style={{ background: placeholder }} onLoad={() => setLoaded(true)} />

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
      <div
        className={`${styles.layout} ${aside ? styles.withAside : ''} ${details || motion ? styles.withDetails : ''} ${motion ? styles.withMotion : ''}`}
        style={{ '--ratio': motion ? motion.ratio : src ? ratio : (details?.[0].ratio ?? ratio) } as CSSProperties}
      >
        <div ref={image} className={styles.image}>
          {otherSide ? (
            <button
              type="button"
              className={styles.flip}
              data-flipped={flipped}
              aria-label={`Lật vé. Đang xem: ${flipped ? otherSide.alt : alt}`}
              onClick={(event) => {
                event.stopPropagation()
                setFlipped(!flipped)
              }}
            >
              <img src={src} alt="" />
              <img src={otherSide.src} alt="" data-edged={otherSide.edged} />
            </button>
          ) : motion ? (
            <button
              type="button"
              className={styles.motion}
              aria-label={`Xem lại chuyển động: ${alt}`}
              onClick={(event) => {
                event.stopPropagation()
                replay()
              }}
            >
              <video
                ref={film}
                src={motion.src}
                data-rolling={rolling}
                muted
                playsInline
                preload="auto"
                aria-hidden="true"
                onPlaying={() => setRolling(true)}
              />
            </button>
          ) : details ? (
            <button
              type="button"
              className={styles.steps}
              onClick={(event) => {
                event.stopPropagation()
                setStep(step < details.length ? step + 1 : firstStep)
              }}
            >
              {src && <span data-shown={step === 0}>{whole}</span>}
              {details.map((detail, index) => (
                <span
                  key={detail.src}
                  className={styles.detail}
                  style={{ '--detail': detail.ratio } as CSSProperties}
                  data-shown={step === index + 1}
                >
                  <img src={detail.src} alt={detail.alt} />
                </span>
              ))}
            </button>
          ) : (
            whole
          )}
        </div>
        {aside && (
          <div ref={note} className={styles.aside}>
            {aside}
            {otherSide && <small>Bấm vào vé để xem mặt {flipped ? 'sau' : 'trước'}</small>}
          </div>
        )}
      </div>
      {motion && (
        <div ref={note} className={styles.hint}>
          Bấm vào hình để xem lại
        </div>
      )}
      {details && (
        <div ref={note} className={styles.hint} aria-live="polite">
          {step === 0 && 'Bấm vào ảnh để xem từng hình'}
          {step > 0 && `Hình ${step}/${details.length}. Bấm vào ảnh để ${step < details.length ? 'xem tiếp' : src ? 'về ảnh chung' : 'xem lại từ đầu'}`}
        </div>
      )}
      <button type="button" className={styles.close} aria-label="Đóng ảnh">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 5l14 14M19 5L5 19" />
        </svg>
      </button>
    </dialog>
  )
}
