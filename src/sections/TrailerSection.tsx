import drummer from '../assets/trailer/drummer-600.webp'
import fiddler from '../assets/trailer/fiddler-600.webp'
import ring from '../assets/trailer/ring-800.webp'
import trailer1080 from '../assets/trailer/trailer-1080.mp4'
import trailer720 from '../assets/trailer/trailer-720.mp4'
import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import board from '../components/artboard.module.css'
import { ShadowTheatre } from './ShadowTheatre'
import styles from './TrailerSection.module.css'

/** show: rạp rối bóng · loading: đã bấm, chờ video · film: đang chiếu · failed: không mở được */
type Mode = 'show' | 'loading' | 'film' | 'failed'

const LABELS: Record<Mode, string> = {
  show: 'Xem trailer',
  loading: 'Đang mở…',
  film: 'Xem trailer',
  failed: 'Chưa mở được, thử lại',
}

export function TrailerSection() {
  const [mode, setMode] = useState<Mode>('show')
  const [visible, setVisible] = useState(false)
  const screenRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  // Cuộn đi chỗ khác thì rạp nghỉ và video tạm dừng, để tiếng không theo sang phần khác.
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting)
        if (!entry.isIntersecting && !document.fullscreenElement) videoRef.current?.pause()
      },
      { threshold: 0.35 },
    )
    if (screenRef.current) observer.observe(screenRef.current)
    return () => observer.disconnect()
  }, [])

  const play = () => {
    setMode('loading')
    videoRef.current?.play().catch((error: DOMException) => {
      setMode(error.name === 'AbortError' ? 'show' : 'failed')
    })
  }

  const onPlaying = () => {
    // Nút sắp ẩn: chuyển tiêu điểm sang video để dùng tiếp bàn phím
    if (document.activeElement === buttonRef.current) videoRef.current?.focus({ preventScroll: true })
    setMode('film')
  }

  const onEnded = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    setMode('show')
  }

  return (
    <section id="hoat-dong" className={`${board.board} ${styles.trailer}`}>
      <h2 className={`${board.place} ${styles.title}`}>Trailer</h2>
      <div className={styles.stage} data-mode={mode} data-live={visible && mode !== 'film'}>
        <img className={`${board.place} ${styles.ring}`} src={ring} width={800} height={1126} loading="lazy" alt="" />
        {/* Khung trailer: thiết kế để trống. Rạp rối bóng làm màn chờ, bấm thì chiếu video. */}
        <div ref={screenRef} className={`${board.place} ${styles.screen}`}>
          <video
            ref={videoRef}
            className={styles.film}
            preload="none"
            playsInline
            controls={mode === 'film'}
            aria-label="Trailer sự kiện Vọng Bóng"
            onPlaying={onPlaying}
            onEnded={onEnded}
          >
            <source media="(max-width: 699px)" src={trailer720} type="video/mp4" />
            <source src={trailer1080} type="video/mp4" />
          </video>
          <div className={styles.theatre}>
            <ShadowTheatre />
            {/* Cả khung là nút, bấm đâu cũng chiếu */}
            <button ref={buttonRef} type="button" className={styles.play} aria-disabled={mode === 'loading'} onClick={play}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8.5 6v12l10-6z" />
              </svg>
              <span>{LABELS[mode]}</span>
            </button>
            {/* Lối vào trang múa rối bằng tay (khách chốt đặt ở phần này), không có trong thiết kế */}
            <Link to="/mua-roi" className={styles.puppets}>
              Tự tay múa rối
            </Link>
          </div>
        </div>
        <img
          className={`${board.place} ${styles.drummer}`}
          src={drummer}
          width={600}
          height={685}
          loading="lazy"
          alt="Con rối đánh trống"
        />
        <img
          className={`${board.place} ${styles.fiddler}`}
          src={fiddler}
          width={600}
          height={769}
          loading="lazy"
          alt="Con rối kéo nhị"
        />
      </div>
    </section>
  )
}
