// Nhận diện bàn tay ở luồng riêng: mỗi lần mất khoảng 40–50 ms, chạy chung với trang thì hình sẽ giật.
import { HandLandmarker } from '@mediapipe/tasks-vision'
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_module_internal.wasm?url'
import modelAssetPath from '../assets/puppet/hand-landmarker.task?url'

export type Point = { x: number; y: number }
export type WorkerMessage =
  | { type: 'ready' }
  | { type: 'failed'; reason: string }
  /** Mỗi bàn tay là 21 điểm, toạ độ 0–1 theo khung camera (chưa soi gương). */
  | { type: 'hands'; time: number; hands: Point[][] }

const send = (message: WorkerMessage) => self.postMessage(message)

function create(delegate: 'GPU' | 'CPU') {
  return HandLandmarker.createFromOptions(
    { wasmLoaderPath, wasmBinaryPath },
    {
      baseOptions: { modelAssetPath, delegate },
      runningMode: 'VIDEO',
      numHands: 2,
      // Đã thấy tay rồi thì dễ tính hơn mặc định (0,5), để vung nhanh bị nhoè vẫn bám theo
      minHandPresenceConfidence: 0.4,
      minTrackingConfidence: 0.4,
    },
  )
}

/** Lần nhận diện đầu tiên mất vài giây, nên chạy nháp trên khung trống trước khi báo sẵn sàng. */
async function prepare(delegate: 'GPU' | 'CPU') {
  const landmarker = await create(delegate)
  const blank = new OffscreenCanvas(64, 64)
  blank.getContext('2d')?.fillRect(0, 0, 64, 64)
  landmarker.detectForVideo(blank.transferToImageBitmap(), 0)
  return landmarker
}

// Máy không dùng được card đồ hoạ thì chạy bằng CPU, chỉ chậm hơn một chút.
const loading = prepare('GPU').catch(() => prepare('CPU'))
loading.then(
  () => send({ type: 'ready' }),
  (error: unknown) => send({ type: 'failed', reason: String(error) }),
)

self.onmessage = async ({ data }: MessageEvent<{ frame: ImageBitmap; time: number }>) => {
  const { frame, time } = data
  try {
    const { landmarks } = (await loading).detectForVideo(frame, time)
    send({ type: 'hands', time, hands: landmarks.map((hand) => hand.map(({ x, y }) => ({ x, y }))) })
  } catch (error) {
    send({ type: 'failed', reason: String(error) })
  } finally {
    frame.close()
  }
}
