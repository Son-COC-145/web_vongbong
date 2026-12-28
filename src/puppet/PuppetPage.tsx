import { Link } from '@tanstack/react-router'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { SpeakerIcon } from '../components/SpeakerIcon'
import { Centering } from './centering'
import { CameraError, watchHands, type CameraProblem } from './handCamera'
import type { Point } from './handWorker'
import { HandSides, type Hands, type Side } from './hands'
import styles from './PuppetPage.module.css'
import { PUPPETS } from './puppets'
import { loadPuppet, PuppetShow } from './show'
import { PuppetSound } from './sound'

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
  const [puppet, setPuppet] = useState(PUPPETS[0])
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null)
  const [seen, setSeen] = useState(0)
  /** Đã căn xong theo người chơi, con rối bắt đầu nghe theo tay */
  const [ready, setReady] = useState(false)
  const [muted, setMuted] = useState(false)

  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const front = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const overlay = useRef<HTMLCanvasElement>(null)
  const session = useRef<AbortController>(null)
  const centering = useRef(new Centering())
  const bar = useRef<HTMLElement>(null)

  const hands = useRef<Hands>(NO_HANDS)
  const show = useRef<PuppetShow>(null)
  const sound = useRef<PuppetSound>(null)
  const grabs = useRef(new Map<number, Side>())

  useEffect(() => {
    const current = new PuppetShow(canvas.current!)
    show.current = current
    const measure = () => {
      const { width, height } = stage.current!.getBoundingClientRect()
      current.resize(width, height, front.current!.offsetHeight)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(stage.current!)
    observer.observe(front.current!)
    measure()

    let last = performance.now()
    let frame = requestAnimationFrame(function draw(now) {
      const seconds = Math.max(0, now - last) / 1000
      // Vẽ ở dòng riêng: gộp vào lời gọi sau dấu ?. thì chưa có tiếng là không vẽ gì cả
      const scene = current.frame(hands.current, seconds, session.current !== null)
      sound.current?.follow(scene, hands.current, seconds)
      last = now
      frame = requestAnimationFrame(draw)
    })

    // Tải sẵn cả ba con rối, để lúc đổi là hiện ngay
    for (const choice of PUPPETS) loadPuppet(choice).catch(() => {})
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  useEffect(() => {
    show.current!.play(puppet).catch(() => {})
  }, [puppet])

  // Rời trang là tắt camera và tiếng ngay
  useEffect(
    () => () => {
      session.current?.abort()
      sound.current?.close()
      sound.current = null
    },
    [],
  )

  const recenter = () => {
    centering.current = new Centering()
    hands.current = NO_HANDS
    setReady(false)
  }

  const stop = (next: Mode, reason: keyof typeof PROBLEMS | null = null) => {
    session.current?.abort()
    session.current = null
    hands.current = NO_HANDS
    grabs.current.clear()
    setSeen(0)
    recenter()
    setProblem(reason)
    setMode(next)
    if (next === 'intro') sound.current?.pause()
    else {
      // Vẫn đang trong cú bấm của người xem, trình duyệt mới cho mở tiếng
      sound.current ??= new PuppetSound((side, volume) => show.current?.ripple(side, volume))
      sound.current.start()
    }
  }

  const toggleSound = () => {
    if (sound.current) sound.current.muted = !muted
    setMuted(!muted)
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
          const now = performance.now()
          const { videoWidth, videoHeight } = video.current!
          const palms = sides.update(found, now, videoWidth / videoHeight)
          setSeen(Number(palms.left !== null) + Number(palms.right !== null))
          if (!centering.current.done) {
            const progress = centering.current.watch(palms, sides.size, now)
            if (bar.current) bar.current.style.transform = `scaleX(${progress})`
            if (centering.current.done) setReady(true)
          }
          hands.current = centering.current.apply(palms)
          // Cùng tỉ lệ với hình camera thì mới bị cắt mép giống nhau, xương tay mới khớp
          const height = Math.round((480 * videoHeight) / videoWidth)
          if (overlay.current && overlay.current.height !== height) overlay.current.height = height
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
    const box = stage.current!.getBoundingClientRect()
    const at = show.current!.toHand(side, { x: event.clientX - box.left, y: event.clientY - box.top })
    hands.current = { ...hands.current, [side]: at }
  }
  const grab = (event: PointerEvent) => {
    if (mode !== 'touch' || grabs.current.size > 1) return
    const taken = [...grabs.current.values()][0]
    const box = stage.current!.getBoundingClientRect()
    const near = show.current!.nearestHand({ x: event.clientX - box.left, y: event.clientY - box.top })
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
  const soundLabel = muted ? 'Bật tiếng' : 'Tắt tiếng'
  const centered = mode !== 'camera' || ready

  // Cách chơi hiện vài giây mỗi lần bắt đầu hoặc đổi con rối, rồi nhường chỗ cho sân khấu
  const lesson = dancing && centered ? `${mode} ${puppet.id}` : ''
  const [learned, setLearned] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => setLearned(lesson), 7000)
    return () => window.clearTimeout(timer)
  }, [lesson])

  let hint = lesson !== learned ? puppet.tip : ''
  if (mode === 'touch' && hint) hint = `Giữ và kéo tay con rối. ${hint}`
  if (mode === 'camera' && !ready) {
    hint = ['Giơ hai bàn tay ngang ngực', 'Giơ thêm tay kia, hoặc giữ yên để múa một tay', 'Giữ yên hai tay một chút'][seen]
  } else if (mode === 'camera' && seen === 0) hint = 'Giơ tay vào khung camera'

  return (
    <main>
      <section className={styles.page} data-mode={mode} data-on-stage={puppet.id}>
        <div
          ref={stage}
          className={styles.stage}
          onPointerDown={grab}
          onPointerMove={drag}
          onPointerUp={release}
          onPointerCancel={release}
        >
          <i className={styles.lamp} />
          <canvas
            ref={canvas}
            className={styles.puppet}
            role="img"
            aria-label={`Con rối ${puppet.name.toLowerCase()} trên sân khấu`}
          />
          <i ref={front} className={styles.front} />
          <div className={styles.cast} role="group" aria-label="Chọn con rối">
            {PUPPETS.map((choice) => (
              <button
                key={choice.id}
                type="button"
                data-puppet={choice.id}
                aria-label={choice.name}
                title={choice.name}
                aria-pressed={choice === puppet}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => setPuppet(choice)}
              >
                <img {...choice.face} draggable={false} alt="" />
              </button>
            ))}
          </div>
        </div>

        <Link to="/" hash="hoat-dong" className={styles.back}>
          Về trang chủ
        </Link>

        {!dancing && (
          <div className={styles.panel}>
            <h1>Múa rối cùng Vọng Bóng</h1>
            <p>Chọn con rối dưới sân khấu, rồi giơ hai bàn tay trước camera. Tay bạn đi đâu, tay con rối theo tới đó.</p>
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
              {centered || <i ref={bar} />}
            </p>
            <div className={styles.tools}>
              <button type="button" aria-label={soundLabel} title={soundLabel} onClick={toggleSound}>
                <SpeakerIcon on={!muted} />
              </button>
              <button type="button" onClick={() => stop('intro')}>
                {mode === 'camera' ? 'Tắt camera' : 'Dừng'}
              </button>
            </div>
          </>
        )}

        {/* Luôn có mặt vì camera cần thẻ video từ trước khi bắt đầu */}
        <div className={styles.corner}>
          {ready && (
            <button type="button" onClick={recenter}>
              Căn lại tay
            </button>
          )}
          <div className={styles.preview}>
            <video ref={video} muted playsInline aria-label="Hình từ camera của bạn" />
            <canvas ref={overlay} width={480} height={360} aria-hidden="true" />
          </div>
        </div>
      </section>
    </main>
  )
}
