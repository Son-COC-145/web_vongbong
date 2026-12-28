import type { Point } from './handWorker'
import type { Hands, Side } from './hands'

export type Joint = 'body' | 'head' | 'skirt' | 'upperLeft' | 'foreLeft' | 'upperRight' | 'foreRight'
export type Part = { joint: Joint; src: string; shadow: string; x: number; y: number; width: number; height: number }
export type Arm = { shoulder: Point; elbow: Point; hand: Point }
export type Puppet = {
  name: string
  width: number
  height: number
  parts: Part[]
  waist: Point
  neck: Point
  arms: Record<Side, Arm>
}

/** Ma trận 2D theo thứ tự của CSS matrix(a, b, c, d, e, f) */
type Matrix = readonly [number, number, number, number, number, number]
export type Pose = {
  joints: Record<Joint, Matrix>
  hands: Record<Side, Point>
}

const multiply = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
]
const apply = (m: Matrix, { x, y }: Point): Point => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] })
const turn = (angle: number, { x, y }: Point, dx = 0, dy = 0): Matrix => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return [cos, sin, -sin, cos, x - cos * x + sin * y + dx, y - sin * x - cos * y + dy]
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const heading = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x)
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))
const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** Lò xo: damping 1 là đến nơi rồi dừng, nhỏ hơn 1 thì đung đưa thêm vài nhịp như vải và đầu rối. */
class Spring {
  value: number
  speed = 0
  readonly #rate: number
  readonly #damping: number

  constructor(value: number, rate: number, damping = 1) {
    this.value = value
    this.#rate = rate
    this.#damping = damping
  }

  step(target: number, dt: number) {
    this.speed += (this.#rate ** 2 * (target - this.value) - 2 * this.#damping * this.#rate * this.speed) * dt
    this.value += this.speed * dt
    return this.value
  }
}

// Đơn vị rối trên mỗi khung hình camera. Khung 4:3 nên bề cao đi ít hơn bề ngang để tay di chuyển thật đều hai chiều.
const REACH = { x: 1200, y: 900 }
/** Cả hai tay cùng đi ngang thì rối đi xa hơn tay, để tới được hai bên sân khấu. */
const TRAVEL = 1800
/** Độ cao của khung camera ứng với ngang ngực rối */
const CHEST = 330
const STEP = 1 / 240

/** Gấu váy hay chân rối phải chìm dưới mép sân khấu chừng này đơn vị, để lúc rối nhấc và nghiêng hết cỡ vẫn không lộ */
export const SINK = 150

/** Biến vị trí hai bàn tay thành dáng của con rối. Rối có trọng lượng: mọi thứ đi qua lò xo, đầu và váy trễ một nhịp. */
export class PuppetMotion {
  readonly #puppet: Puppet
  readonly #rest: Record<Side, Point>
  #targets: Record<Side, [Spring, Spring]>
  #x = new Spring(0, 11)
  #y = new Spring(0, 12)
  #lean = new Spring(0, 10, 0.8)
  #head = new Spring(0, 8, 0.35)
  #skirt = new Spring(0, 6.5, 0.28)
  #clock = 0
  // Máy giảm chuyển động: rối chỉ động khi có người điều khiển
  readonly #breathes = !matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(puppet: Puppet) {
    this.#puppet = puppet
    const rest = (side: Side) => ({
      x: 0.5 + (puppet.arms[side].hand.x - puppet.waist.x) / REACH.x,
      y: 0.5 + (puppet.arms[side].hand.y - CHEST) / REACH.y,
    })
    this.#rest = { left: rest('left'), right: rest('right') }
    const springs = ({ x, y }: Point): [Spring, Spring] => [new Spring(x, 22), new Spring(y, 22)]
    this.#targets = { left: springs(this.#rest.left), right: springs(this.#rest.right) }
  }

  /** Điểm trên sân khấu (đơn vị rối, gốc ở chỗ rối đứng) ứng với vị trí tay nào, dùng khi kéo bằng chuột. */
  toHand(side: Side, { x, y }: Point): Point {
    const offset = this.#rest[side].x - (this.#rest.left.x + this.#rest.right.x) / 2
    const middle = 0.5 + (x - this.#puppet.waist.x - offset * REACH.x) / TRAVEL
    return { x: middle + offset, y: 0.5 + (y - CHEST) / REACH.y }
  }

  /** `limit`: rối được đi sang mỗi bên bao xa */
  step(hands: Hands, seconds: number, limit: number): Pose {
    const goal = this.#goal(hands)
    const dt = Math.min(seconds, 0.1)
    // Chia nhỏ bước để lò xo không vọt khi máy vẽ chậm
    const steps = Math.max(1, Math.ceil(dt / STEP))
    for (let i = 0; i < steps; i++) this.#advance(goal, dt / steps, limit)
    this.#clock += dt
    return this.#pose()
  }

  /** Không thấy tay nào thì tay rối đó về tư thế nghỉ, nhưng vẫn đi theo tay còn lại. */
  #goal(hands: Hands): Record<Side, Point> {
    const { left, right } = this.#rest
    const gap = right.x - left.x
    return {
      left: hands.left ?? { x: hands.right ? hands.right.x - gap : left.x, y: left.y },
      right: hands.right ?? { x: hands.left ? hands.left.x + gap : right.x, y: right.y },
    }
  }

  #advance(goal: Record<Side, Point>, dt: number, limit: number) {
    const place = (side: Side) => {
      const [x, y] = this.#targets[side]
      return { x: x.step(goal[side].x, dt), y: y.step(goal[side].y, dt) }
    }
    const left = place('left')
    const right = place('right')
    const rest = this.#rest

    const middle = (left.x + right.x) / 2 - (rest.left.x + rest.right.x) / 2
    const height = (left.y + right.y) / 2 - (rest.left.y + rest.right.y) / 2
    const tilt = right.y - left.y - (rest.right.y - rest.left.y)
    this.#x.step(clamp(middle * TRAVEL, -limit, limit), dt)
    this.#y.step(clamp(height * 300, -60, 50), dt)
    this.#lean.step(clamp(tilt * 0.32 + this.#x.speed * 0.00006, -0.16, 0.16), dt)
    this.#head.step(clamp(-this.#x.speed * 0.00028 + tilt * 0.12, -0.24, 0.24), dt)
    this.#skirt.step(clamp(-this.#x.speed * 0.00026 - this.#lean.speed * 0.05, -0.13, 0.13), dt)
  }

  #pose(): Pose {
    const { waist, neck, arms } = this.#puppet
    // Nhịp thở rất nhẹ để rối không đứng đờ khi không ai điều khiển
    const breath = this.#breathes ? Math.sin(this.#clock * 1.7) : 0
    const root = turn(this.#lean.value * 0.45, waist, this.#x.value, this.#y.value + breath * 2)
    const body = multiply(root, turn(this.#lean.value * 0.55, waist))
    const left = this.#arm('left', body, breath)
    const right = this.#arm('right', body, -breath)
    return {
      joints: {
        body,
        head: multiply(body, turn(this.#head.value + breath * 0.012, neck)),
        skirt: multiply(root, turn(this.#skirt.value + breath * 0.008, waist)),
        upperLeft: left.upper,
        foreLeft: left.fore,
        upperRight: right.upper,
        foreRight: right.fore,
      },
      hands: { left: apply(left.fore, arms.left.hand), right: apply(right.fore, arms.right.hand) },
    }
  }

  /** Gập vai và khuỷu sao cho bàn tay rối tới đúng chỗ tay người chỉ */
  #arm(side: Side, body: Matrix, breath: number) {
    const { shoulder, elbow, hand } = this.#puppet.arms[side]
    const [x, y] = this.#targets[side]
    const middle = (this.#targets.left[0].value + this.#targets.right[0].value) / 2
    const centre = (this.#rest.left.x + this.#rest.right.x) / 2
    // Theo giữa hai tay chứ không theo giữa khung, vì cả con rối đã đi theo phần đó
    const target = {
      x: this.#puppet.waist.x + this.#x.value + (x.value - middle + centre - 0.5) * REACH.x,
      y: CHEST + (y.value - 0.5) * REACH.y + breath * 4,
    }

    const pivot = apply(body, shoulder)
    const [a, b] = [length(shoulder, elbow), length(elbow, hand)]
    // Chừa một chút để tay không duỗi thẳng đơ hay gập sát
    const reach = clamp(length(pivot, target), Math.abs(a - b) + 22, (a + b) * 0.995)
    const bend = Math.acos(clamp((a * a + reach * reach - b * b) / (2 * a * reach), -1, 1))
    // Khuỷu luôn trĩu xuống, giống tư thế trong hình gốc
    const elbowSide = side === 'left' ? -1 : 1
    const upperAngle = heading(pivot, target) + bend * elbowSide
    const joint = { x: pivot.x + Math.cos(upperAngle) * a, y: pivot.y + Math.sin(upperAngle) * a }
    const end = {
      x: pivot.x + Math.cos(heading(pivot, target)) * reach,
      y: pivot.y + Math.sin(heading(pivot, target)) * reach,
    }
    const attach = (angle: number, from: Point, to: Point): Matrix => turn(angle, from, to.x - from.x, to.y - from.y)
    return {
      upper: attach(wrap(upperAngle - heading(shoulder, elbow)), shoulder, pivot),
      fore: attach(wrap(heading(joint, end) - heading(elbow, hand)), elbow, joint),
    }
  }
}
