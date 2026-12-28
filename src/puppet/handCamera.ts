import type { Point, WorkerMessage } from './handWorker'

export type CameraProblem = 'unsupported' | 'denied' | 'missing' | 'busy' | 'model'

export class CameraError extends Error {
  readonly problem: CameraProblem

  constructor(problem: CameraProblem, cause?: unknown) {
    super(problem, { cause })
    this.problem = problem
  }
}

const PROBLEMS: Record<string, CameraProblem> = {
  NotAllowedError: 'denied',
  SecurityError: 'denied',
  NotFoundError: 'missing',
  OverconstrainedError: 'missing',
}

async function openCamera() {
  // Trình duyệt chỉ cho dùng camera trên https hoặc localhost; ở nơi khác mediaDevices không tồn tại.
  if (!navigator.mediaDevices?.getUserMedia) throw new CameraError('unsupported')
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
    })
  } catch (error) {
    throw new CameraError(PROBLEMS[(error as DOMException).name] ?? 'busy', error)
  }
}

/** Mở camera và bộ nhận diện. Hình chỉ đi từ camera sang luồng nhận diện trong cùng máy, không gửi đi đâu.
    `onHands` nhận các bàn tay đã soi gương. Gọi `signal.abort()` để tắt hẳn camera. */
export async function watchHands(
  video: HTMLVideoElement,
  signal: AbortSignal,
  onHands: (hands: Point[][]) => void,
  onLost: () => void,
) {
  const stream = await openCamera()
  const worker = new Worker(new URL('./handWorker.ts', import.meta.url), { type: 'module' })
  let timer = 0

  const stop = () => {
    window.clearInterval(timer)
    worker.terminate()
    for (const track of stream.getTracks()) track.stop()
    video.srcObject = null
  }
  signal.addEventListener('abort', stop, { once: true })
  if (signal.aborted) return stop()

  video.srcObject = stream
  // Rút camera hoặc thu lại quyền giữa chừng
  for (const track of stream.getTracks()) track.addEventListener('ended', onLost)

  try {
    await Promise.all([
      video.play(),
      new Promise<void>((resolve, reject) => {
        worker.onerror = (event) => reject(new CameraError('model', event.message))
        worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
          if (data.type === 'ready') resolve()
          else if (data.type === 'failed') reject(new CameraError('model', data.reason))
        }
      }),
    ])
  } catch (error) {
    stop()
    throw error
  }

  // Mỗi lúc chỉ gửi một khung: máy chậm thì bỏ bớt khung chứ không dồn lại thành trễ.
  let busy = false
  let shown = -1
  worker.onerror = onLost
  worker.onmessage = ({ data }: MessageEvent<WorkerMessage>) => {
    busy = false
    if (data.type === 'hands') onHands(data.hands.map((hand) => hand.map(({ x, y }) => ({ x: 1 - x, y }))))
    else if (data.type === 'failed') onLost()
  }
  timer = window.setInterval(async () => {
    if (busy || video.readyState < 2 || video.currentTime === shown) return
    busy = true
    shown = video.currentTime
    try {
      const frame = await createImageBitmap(video)
      worker.postMessage({ frame, time: performance.now() }, [frame])
    } catch {
      busy = false
    }
  }, 12)
}
