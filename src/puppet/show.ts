import type { Point } from './handWorker'
import type { Hands, Side } from './hands'
import { ClothPainter, Sleeve } from './cloth'
import { PuppetMotion, type Matrix, type Part, type Pose, type Puppet } from './rig'

type Sprite = Omit<Part, 'sleeve'> & { picture: ImageBitmap; silhouette: ImageBitmap; cloth?: { side: Side; sleeve: Sleeve } }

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
      puppet.parts.map(async ({ sleeve: side, ...part }) => {
        const [picture, silhouette] = await Promise.all([loadBitmap(part.image), loadBitmap(part.shadow)])
        const arm = side && puppet.arms[side]
        return { ...part, picture, silhouette, cloth: arm && { side, sleeve: new Sleeve(part, side, arm.shoulder, arm.armhole) } }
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
const WAVE_SECONDS = 1.3

/** Vẽ con rối đang diễn lên một canvas duy nhất. Mỗi mảnh một thẻ ảnh thì trình duyệt phải giữ khoảng 30 lớp
    chồng nhau, máy thiếu bộ nhớ đồ hoạ sẽ bỏ sót lớp và nhấp nháy. */
export class PuppetShow {
  readonly #canvas: HTMLCanvasElement
  readonly #context: CanvasRenderingContext2D
  /** Bóng rồi tới hình ghép xong ở đây mới dán ra: chỗ các mảnh chồng nhau không bị đậm hơn */
  readonly #table = document.createElement('canvas').getContext('2d')!
  readonly #cloth = new ClothPainter()
  readonly #rod: string
  readonly #mark: string
  readonly #still = matchMedia('(prefers-reduced-motion: reduce)').matches
  #stage = { width: 0, height: 0, front: 0 }
  #wanted: Puppet | null = null
  #actor: Actor | null = null
  #next: Actor | null = null
  #view: View = { scale: 1, left: 0, top: 0 }
  /** 0: đang đứng trên sân khấu, 1: đã khuất hẳn phía dưới */
  #hidden = 1
  #pose: Pose | null = null
  /** Vòng sóng lan ra theo tiếng nhạc; toạ độ trên sân khấu, đơn vị rối */
  #waves: (Point & { age: number; volume: number })[] = []
  /** Hai chấm chỉ chỗ tay người chơi, đậm dần khi tay rối với không tới */
  #marks: Record<Side, number> = { left: 0, right: 0 }

  constructor(canvas: HTMLCanvasElement) {
    this.#canvas = canvas
    this.#context = canvas.getContext('2d')!
    const { color, outlineColor } = getComputedStyle(canvas)
    this.#rod = color
    this.#mark = outlineColor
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

  /** Tay rối nào ở gần điểm này hơn, để chuột hay ngón tay nắm lấy */
  nearestHand({ x, y }: Point): Side {
    if (!this.#pose) return 'left'
    const { scale, left, top } = this.#view
    const far = (hand: Point) => Math.hypot(hand.x * scale + left - x, hand.y * scale + top - y)
    return far(this.#pose.hands.left) <= far(this.#pose.hands.right) ? 'left' : 'right'
  }

  /** Có tiếng nhạc: một vòng sóng lan ra từ nhạc cụ */
  ripple(side: Side, volume: number) {
    if (this.#still || !this.#pose || !this.#actor || (this.#waves.at(-1)?.age ?? 1) < 0.13) return
    const { instrument } = this.#actor.puppet
    let at = this.#pose.hands[side]
    if (instrument) {
      const [a, b, c, d, e, f] = this.#pose.joints[instrument.joint]
      const { x, y } = instrument.at
      at = { x: a * x + c * y + e, y: b * x + d * y + f }
    }
    this.#waves.push({ ...at, age: 0, volume })
  }

  /** Trả về cảnh đang diễn; không có gì khi con rối đang lặn xuống hay mới nhô lên */
  frame(hands: Hands, seconds: number, marks = false): Scene | null {
    const dt = Math.min(seconds, 0.1)
    if (!this.#actor) this.#hidden = 1
    else if (this.#next) this.#hidden = Math.min(1, this.#hidden + dt / SINK_SECONDS)
    else this.#hidden = Math.max(0, this.#hidden - dt / RISE_SECONDS)
    if (this.#still) this.#hidden = 0

    const swap = this.#next !== null && (this.#still || this.#hidden === 1)
    if (swap) {
      this.#actor = this.#next
      this.#next = null
      this.#waves = []
    }

    const { width, height } = this.#stage
    const ratio = Math.min(devicePixelRatio, MAX_RATIO)
    for (const canvas of [this.#canvas, this.#table.canvas]) {
      const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)]
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
    }

    if (!this.#actor || !width) return null
    const { puppet, motion } = this.#actor
    this.#follow(puppet, swap ? 1 : dt === 0 ? 0 : 1 - Math.exp(-dt * 6))
    const limit = Math.max(0, width / 2 / this.#view.scale - puppet.width * 0.34)
    const pose = motion.step(hands, dt, limit)
    this.#pose = pose
    for (const wave of this.#waves) wave.age += dt / WAVE_SECONDS
    this.#waves = this.#waves.filter(({ age }) => age < 1)
    for (const side of ['left', 'right'] as const) {
      const [hand, aim] = [pose.hands[side], pose.aims[side]]
      const apart = Math.hypot(hand.x - aim.x, hand.y - aim.y) / puppet.height
      const goal = marks && hands[side] && !this.#next ? Math.min(1, 0.35 + apart * 8) : 0
      this.#marks[side] += (goal - this.#marks[side]) * (1 - Math.exp(-dt * 10))
    }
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

  #draw({ puppet, sprites }: Actor, { joints, bends, hands, aims }: Pose, ratio: number) {
    const context = this.#context
    const { width, height } = this.#canvas
    const scale = this.#view.scale * ratio
    const left = this.#view.left * ratio
    // Lặn nhanh dần, nhô lên chậm dần
    const top = this.#view.top * ratio + this.#hidden ** 3 * puppet.height * 1.15 * scale
    const onStage = ([a, b, c, d, e, f]: Matrix): Matrix => [a * scale, b * scale, c * scale, d * scale, e * scale + left, f * scale + top]
    const place = (target: CanvasRenderingContext2D, matrix: Matrix) => target.setTransform(...onStage(matrix))
    const table = this.#table
    const assemble = (kind: 'picture' | 'silhouette') => {
      table.resetTransform()
      table.clearRect(0, 0, width, height)
      table.imageSmoothingQuality = 'medium'
      sprites.forEach((sprite, index) => {
        if (!sprite.cloth) {
          place(table, joints[sprite.joint])
          table.drawImage(sprite[kind], sprite.x, sprite.y, sprite.width, sprite.height)
        } else if (!sprites[index - 1]?.cloth) {
          // Hai tay áo nằm liền nhau thì vẽ chung một lượt
          const next = sprites.findIndex((other, i) => i > index && !other.cloth)
          this.#cloth.draw(table, sprites.slice(index, next < 0 ? undefined : next).map(({ cloth, [kind]: picture }) => ({ sleeve: cloth!.sleeve, picture })))
        }
      })
    }
    for (const { cloth } of sprites) cloth?.sleeve.pose(bends[cloth.side], onStage(joints.body))

    context.resetTransform()
    context.clearRect(0, 0, width, height)

    // Sóng nằm sau con rối: toả nhanh lúc đầu rồi chậm và mờ dần
    place(context, [1, 0, 0, 1, 0, 0])
    context.strokeStyle = this.#rod
    for (const { x, y, age, volume } of this.#waves) {
      const spread = 1 - (1 - age) ** 2
      context.globalAlpha = (0.2 + 0.35 * volume) * (1 - age) ** 1.5
      context.lineWidth = puppet.height * (0.014 - 0.01 * spread)
      context.beginPath()
      context.arc(x, y, puppet.height * (0.05 + (0.3 + 0.4 * volume) * spread), 0, Math.PI * 2)
      context.stroke()
    }
    context.globalAlpha = 1
    context.resetTransform()

    assemble('silhouette')
    for (const { x, y, opacity } of puppet.shadows) {
      context.globalAlpha = opacity
      context.drawImage(table.canvas, x * scale, y * scale)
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

    assemble('picture')
    context.resetTransform()
    context.drawImage(table.canvas, 0, 0)

    // Cỡ chấm tính theo màn hình, không theo cỡ rối
    context.fillStyle = this.#rod
    context.strokeStyle = this.#mark
    context.lineWidth = 4 * ratio
    for (const side of ['left', 'right'] as const) {
      context.globalAlpha = this.#marks[side]
      context.beginPath()
      context.arc(aims[side].x * scale + left, aims[side].y * scale + top, 11 * ratio, 0, Math.PI * 2)
      context.fill()
      context.stroke()
    }
    context.globalAlpha = 1
  }
}
