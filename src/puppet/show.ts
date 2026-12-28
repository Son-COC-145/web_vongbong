import type { Point } from './handWorker'
import type { Hands, Side } from './hands'
import { PuppetMotion, type Matrix, type Part, type Pose, type Puppet } from './rig'

type Sprite = Part & { picture: ImageBitmap; silhouette: ImageBitmap }

const loaded = new Map<Puppet, Promise<Sprite[]>>()

async function loadBitmap(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  return createImageBitmap(image)
}

/** Tải và giải mã xong toàn bộ hình của một con rối. Chỉ làm một lần cho mỗi con. */
export function loadPuppet(puppet: Puppet) {
  let sprites = loaded.get(puppet)
  if (!sprites) {
    sprites = Promise.all(
      puppet.parts.map(async (part) => {
        const [picture, silhouette] = await Promise.all([loadBitmap(part.image), loadBitmap(part.shadow)])
        return { ...part, picture, silhouette }
      }),
    )
    // Lỗi mạng thì lần chọn sau tải lại
    sprites.catch(() => loaded.delete(puppet))
    loaded.set(puppet, sprites)
  }
  return sprites
}

type Actor = { puppet: Puppet; sprites: Sprite[]; motion: PuppetMotion }
/** Con rối đang diễn và dáng của nó, để phần tiếng đi theo */
export type Scene = { puppet: Puppet; pose: Pose }
/** Cỡ rối trên màn hình và chỗ rối đứng */
type View = { scale: number; left: number; top: number }

const SINK_SECONDS = 0.28
const RISE_SECONDS = 0.75
/** Màn hình rất nét cũng chỉ vẽ gấp đôi, nét hơn nữa mắt không thấy mà máy phải vẽ nhiều hơn hẳn */
const MAX_RATIO = 2

/** Vẽ con rối đang diễn lên một canvas duy nhất. Mỗi mảnh một thẻ ảnh thì trình duyệt phải giữ khoảng 30 lớp
    chồng nhau, máy thiếu bộ nhớ đồ hoạ sẽ bỏ sót lớp và nhấp nháy. */
export class PuppetShow {
  readonly #canvas: HTMLCanvasElement
  readonly #context: CanvasRenderingContext2D
  /** Bóng ghép xong ở đây rồi mới dán ra, để chỗ các mảnh chồng nhau không bị đậm hơn */
  readonly #shade = document.createElement('canvas').getContext('2d')!
  readonly #rod: string
  readonly #still = matchMedia('(prefers-reduced-motion: reduce)').matches
  #stage = { width: 0, height: 0, front: 0 }
  #wanted: Puppet | null = null
  #actor: Actor | null = null
  #next: Actor | null = null
  #view: View = { scale: 1, left: 0, top: 0 }
  /** 0: đang đứng trên sân khấu, 1: đã khuất hẳn phía dưới */
  #hidden = 1

  constructor(canvas: HTMLCanvasElement) {
    this.#canvas = canvas
    this.#context = canvas.getContext('2d')!
    this.#rod = getComputedStyle(canvas).color
  }

  /** Đổi con rối: con cũ lặn xuống, con mới nhô lên. Hình chưa tải xong thì con cũ diễn tiếp. */
  async play(puppet: Puppet) {
    this.#wanted = puppet
    const sprites = await loadPuppet(puppet)
    if (this.#wanted !== puppet) return
    this.#next = this.#actor?.puppet === puppet ? null : { puppet, sprites, motion: new PuppetMotion(puppet) }
  }

  /** `front`: bề cao mép sân khấu che phía trước con rối */
  resize(width: number, height: number, front: number) {
    this.#stage = { width, height, front }
    // Đổi cỡ canvas là mất hình, nên vẽ lại ngay chứ không đợi khung sau
    this.frame({ left: null, right: null }, 0)
  }

  /** Điểm trên sân khấu ứng với vị trí tay nào, dùng khi kéo bằng chuột */
  toHand(side: Side, { x, y }: Point): Point | null {
    const { scale, left, top } = this.#view
    return this.#actor?.motion.toHand(side, { x: (x - left) / scale, y: (y - top) / scale }) ?? null
  }

  /** Trả về cảnh đang diễn; không có gì khi con rối đang lặn xuống hay mới nhô lên */
  frame(hands: Hands, seconds: number): Scene | null {
    const dt = Math.min(seconds, 0.1)
    if (!this.#actor) this.#hidden = 1
    else if (this.#next) this.#hidden = Math.min(1, this.#hidden + dt / SINK_SECONDS)
    else this.#hidden = Math.max(0, this.#hidden - dt / RISE_SECONDS)
    if (this.#still) this.#hidden = 0

    const swap = this.#next !== null && (this.#still || this.#hidden === 1)
    if (swap) {
      this.#actor = this.#next
      this.#next = null
    }

    const { width, height } = this.#stage
    const ratio = Math.min(devicePixelRatio, MAX_RATIO)
    for (const canvas of [this.#canvas, this.#shade.canvas]) {
      const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)]
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
    }

    if (!this.#actor || !width) return null
    const { puppet, motion } = this.#actor
    this.#follow(puppet, swap ? 1 : dt === 0 ? 0 : 1 - Math.exp(-dt * 6))
    const limit = Math.max(0, width / 2 / this.#view.scale - puppet.width * 0.34)
    const pose = motion.step(hands, dt, limit)
    this.#draw(this.#actor, pose, ratio)
    return this.#next || this.#hidden > 0.4 ? null : { puppet, pose }
  }

  /** Sân khấu đổi cỡ thì rối đi dần tới cỡ và chỗ đứng mới. Con rối vừa ra thì đúng cỡ ngay. */
  #follow(puppet: Puppet, amount: number) {
    const { width, height, front } = this.#stage
    // Eo đứng giữa sân khấu, nên phía rộng hơn phải vừa nửa bề ngang
    const half = Math.max(puppet.waist.x, puppet.width - puppet.waist.x)
    const scale = Math.min((height * 0.76) / puppet.height, width / 2 / half)
    const goal = {
      scale,
      left: width / 2 - puppet.waist.x * scale,
      top: height - front - (puppet.height - puppet.sink) * scale,
    }
    for (const key of ['scale', 'left', 'top'] as const) {
      this.#view[key] += (goal[key] - this.#view[key]) * (this.#still ? 1 : amount)
    }
  }

  #draw({ puppet, sprites }: Actor, { joints, hands }: Pose, ratio: number) {
    const context = this.#context
    const { width, height } = this.#canvas
    const scale = this.#view.scale * ratio
    const left = this.#view.left * ratio
    // Lặn nhanh dần, nhô lên chậm dần
    const top = this.#view.top * ratio + this.#hidden ** 3 * puppet.height * 1.15 * scale
    const place = (target: CanvasRenderingContext2D, [a, b, c, d, e, f]: Matrix) =>
      target.setTransform(a * scale, b * scale, c * scale, d * scale, e * scale + left, f * scale + top)
    const paint = (target: CanvasRenderingContext2D, kind: 'picture' | 'silhouette') => {
      target.imageSmoothingQuality = 'medium'
      for (const sprite of sprites) {
        place(target, joints[sprite.joint])
        target.drawImage(sprite[kind], sprite.x, sprite.y, sprite.width, sprite.height)
      }
    }

    for (const target of [context, this.#shade]) {
      target.resetTransform()
      target.clearRect(0, 0, width, height)
    }

    paint(this.#shade, 'silhouette')
    for (const { x, y, opacity } of puppet.shadows) {
      context.globalAlpha = opacity
      context.drawImage(this.#shade.canvas, x * scale, y * scale)
    }
    context.globalAlpha = 1

    // Que đi từ tay rối xuống tay người múa ở dưới sân khấu, hơi chụm vào giữa
    const middle = (hands.left.x + hands.right.x) / 2
    const floor = puppet.height + 260
    place(context, [1, 0, 0, 1, 0, 0])
    context.lineWidth = 8
    context.lineCap = 'round'
    context.strokeStyle = this.#rod
    context.beginPath()
    for (const { x, y } of [hands.left, hands.right]) {
      context.moveTo(x, y)
      context.lineTo(x + (middle - x) * 0.45, floor)
    }
    context.stroke()

    paint(context, 'picture')
  }
}
