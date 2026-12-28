import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { FAN } from './fan'
import { CameraError, watchHands, type CameraProblem } from './handCamera'
import type { Point } from './handWorker'
import { HandSides, type Hands, type Side } from './hands'
import { PuppetFigure, type FigureHandle } from './PuppetFigure'
import styles from './PuppetPage.module.css'
import { PuppetMotion, SINK } from './rig'

const PUPPET = FAN
const NO_HANDS: Hands = { left: null, right: null }

/** intro: chưa bắt đầu · loading: đang mở camera và tải bộ nhận diện · camera: múa bằng tay · touch: kéo bằng chuột hay ngón tay */
type Mode = 'intro' | 'loading' | 'camera' | 'touch'

const PROBLEMS: Record<CameraProblem | 'lost', string> = {
  unsupported: 'Trình duyệt này không mở được camera. Hãy mở trang bằng Chrome, Edge hoặc Safari.',
  denied: 'Camera đang bị chặn. Hãy cho phép dùng camera ở biểu tượng cạnh thanh địa chỉ rồi thử lại.',
  missing: 'Không tìm thấy camera trên máy này.',
  busy: 'Không mở được camera. Có thể một ứng dụng khác đang dùng.',
  model: 'Không tải được bộ nhận diện bàn tay. Hãy kiểm tra mạng rồi thử lại.',
  lost: 'Camera vừa bị ngắt. Hãy bật lại để múa tiếp.',
}

// Các đoạn xương bàn tay, để vẽ lên khung camera nhỏ
const FINGERS = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [5, 9, 10, 11, 12],
  [9, 13, 14, 15, 16],
  [13, 17, 18, 19, 20],
  [0, 17],
]

function drawHands(canvas: HTMLCanvasElement | null, hands: Point[][]) {
  const context = canvas?.getContext('2d')
  if (!canvas || !context) return
  const { color, outlineColor } = getComputedStyle(canvas)
  context.clearRect(0, 0, canvas.width, canvas.height)
  context.lineWidth = 5
  context.lineJoin = context.lineCap = 'round'
  context.strokeStyle = color
  context.fillStyle = outlineColor
  for (const hand of hands) {
    context.beginPath()
    for (const finger of FINGERS) {
      finger.forEach((index, order) => {
        const { x, y } = hand[index]
        context[order ? 'lineTo' : 'moveTo'](x * canvas.width, y * canvas.height)
      })
    }
    context.stroke()
    for (const { x, y } of hand) {
      context.beginPath()
      context.arc(x * canvas.width, y * canvas.height, 4, 0, Math.PI * 2)
      context.fill()
    }
  }
}

/** Trang múa rối: người xem giơ hai tay trước camera để điều khiển con rối. Không có trong bản thiết kế. */
export function PuppetPage() {
  const [mode, setMode] = useState<Mode>('intro')
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null)
  const [seen, setSeen] = useState(0)

  const stage = useRef<HTMLDivElement>(null)
  const holder = useRef<HTMLDivElement>(null)
  const front = useRef<HTMLElement>(null)
  const figure = useRef<FigureHandle>(null)
  const video = useRef<HTMLVideoElement>(null)
  const overlay = useRef<HTMLCanvasElement>(null)
  const session = useRef<AbortController>(null)

  const hands = useRef<Hands>(NO_HANDS)
  const motion = useRef<PuppetMotion>(null)
  /** Cỡ rối trên màn hình và chỗ rối đứng, đo lại khi cửa sổ đổi cỡ */
  const view = useRef({ scale: 1, left: 0, top: 0, limit: 0 })
  const grabs = useRef(new Map<number, Side>())

  useEffect(() => {
    motion.current ??= new PuppetMotion(PUPPET)
    const area = stage.current!
    const measure = () => {
      const { width, height } = area.getBoundingClientRect()
      const scale = Math.min((height * 0.76) / PUPPET.height, width / PUPPET.width)
      const left = width / 2 - PUPPET.waist.x * scale
      const top = height - front.current!.offsetHeight - (PUPPET.height - SINK) * scale
      view.current = { scale, left, top, limit: Math.max(0, width / 2 / scale - 330) }
      holder.current!.style.transform = `translate(${left}px, ${top}px) scale(${scale})`
    }
    const observer = new ResizeObserver(measure)
    observer.observe(area)
    observer.observe(front.current!)
    measure()

    let last = performance.now()
    let frame = requestAnimationFrame(function draw(now) {
      const pose = motion.current!.step(hands.current, (now - last) / 1000, view.current.limit)
      last = now
      figure.current?.show(pose, PUPPET.height)
      frame = requestAnimationFrame(draw)
    })
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  // Rời trang là tắt camera ngay
  useEffect(() => () => session.current?.abort(), [])

  const stop = (next: Mode, reason: keyof typeof PROBLEMS | null = null) => {
    session.current?.abort()
    session.current = null
    hands.current = NO_HANDS
    grabs.current.clear()
    setSeen(0)
    setProblem(reason)
    setMode(next)
  }

  const startCamera = async () => {
    stop('loading')
    const current = new AbortController()
    session.current = current
    const sides = new HandSides()
    try {
      await watchHands(
        video.current!,
        current.signal,
        (found) => {
          if (current.signal.aborted) return
          hands.current = sides.update(found, performance.now())
          setSeen(Number(hands.current.left !== null) + Number(hands.current.right !== null))
          drawHands(overlay.current, found)
        },
        () => {
          if (!current.signal.aborted) stop('intro', 'lost')
        },
      )
      if (!current.signal.aborted) setMode('camera')
    } catch (error) {
      if (!current.signal.aborted) stop('intro', error instanceof CameraError ? error.problem : 'busy')
    }
  }

  // Kéo bằng chuột hay ngón tay: mỗi ngón giữ một tay rối, hai ngón thì múa được cả hai tay.
  const drag = (event: PointerEvent) => {
    const side = grabs.current.get(event.pointerId)
    if (!side) return
    const { left, top, scale } = view.current
    const box = stage.current!.getBoundingClientRect()
    const at = { x: (event.clientX - box.left - left) / scale, y: (event.clientY - box.top - top) / scale }
    hands.current = { ...hands.current, [side]: motion.current!.toHand(side, at) }
  }
  const grab = (event: PointerEvent) => {
    if (mode !== 'touch' || grabs.current.size > 1) return
    const taken = [...grabs.current.values()][0]
    const near = event.clientX < window.innerWidth / 2 ? 'left' : 'right'
    const side: Side = taken ? (taken === 'left' ? 'right' : 'left') : near
    grabs.current.set(event.pointerId, side)
    event.currentTarget.setPointerCapture(event.pointerId)
    drag(event)
  }
  const release = (event: PointerEvent) => {
    const side = grabs.current.get(event.pointerId)
    if (!side) return
    grabs.current.delete(event.pointerId)
    hands.current = { ...hands.current, [side]: null }
  }

  const dancing = mode === 'camera' || mode === 'touch'
  const hint =
    mode === 'touch'
      ? 'Giữ và kéo tay của con rối'
      : seen === 0
        ? 'Giơ hai bàn tay vào khung camera'
        : seen === 1
          ? 'Giơ thêm một bàn tay nữa'
          : ''

  return (
    <main>
      <section className={styles.page} data-mode={mode}>
        <div
          ref={stage}
          className={styles.stage}
          onPointerDown={grab}
          onPointerMove={drag}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <i className={styles.lamp} />
          <div className={styles.spot} role="img" aria-label={`Con rối ${PUPPET.name.toLowerCase()} trên sân khấu`}>
            <div ref={holder} className={styles.holder}>
              <PuppetFigure ref={figure} puppet={PUPPET} />
            </div>
          </div>
          <i ref={front} className={styles.front} />
        </div>

        <Link to="/" className={styles.back}>
          Về trang chủ
        </Link>

        {!dancing && (
          <div className={styles.panel}>
            <h1>Múa rối cùng Vọng Bóng</h1>
            <p>Giơ hai bàn tay trước camera, tay bạn đi đâu thì tay con rối theo tới đó.</p>
            {problem && (
              <p className={styles.problem} role="alert">
                {PROBLEMS[problem]}
              </p>
            )}
            <div className={styles.actions}>
              <button type="button" className={styles.primary} disabled={mode === 'loading'} onClick={startCamera}>
                {mode === 'loading' ? 'Đang chuẩn bị…' : 'Bật camera'}
              </button>
              <button type="button" onClick={() => stop('touch')}>
                Kéo bằng chuột hoặc ngón tay
              </button>
            </div>
            <p className={styles.privacy}>Hình từ camera chỉ được xử lý trên máy của bạn, không gửi đi và không lưu lại.</p>
          </div>
        )}

        {dancing && (
          <>
            <h1 className={styles.hidden}>Múa rối cùng Vọng Bóng</h1>
            <p className={styles.hint} role="status" data-shown={hint !== ''}>
              {hint}
            </p>
            <button type="button" className={styles.stop} onClick={() => stop('intro')}>
              {mode === 'camera' ? 'Tắt camera' : 'Dừng'}
            </button>
          </>
        )}

        {/* Luôn có mặt vì camera cần thẻ video từ trước khi bắt đầu */}
        <div className={styles.preview}>
          <video ref={video} muted playsInline aria-label="Hình từ camera của bạn" />
          <canvas ref={overlay} width={480} height={360} aria-hidden="true" />
        </div>
      </section>
    </main>
  )
}
