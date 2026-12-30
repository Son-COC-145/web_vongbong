import type { Point } from './handWorker'
import type { Hands, Side } from './hands'

/** Các khớp có sẵn: root, body, head, ground, upper-left, fore-left, upper-right, fore-right;
    thêm các khớp khai báo trong hanging và bow. */
/** atop: chỉ vẽ đè lên phần hình đã có, không lòi ra ngoài */
export type Part = { atop: boolean; joint: string; image: string; shadow: string; x: number; y: number; width: number; height: number }
/** Miếng vải căng giữa thân và bắp tay, vẽ sau cả hai nên chỉ lấp chỗ khuyết. Góc `top` và `body` giấu dưới thân, góc `arm` giấu dưới bắp tay.
    `cloth`: ba góc lấy vải trên hình tay áo, ứng với ba góc trên; phải nằm gọn trong phần có vải. */
export type Stretch = { top: Point; body: Point; arm: Point; cloth: [Point, Point, Point] }
export type Arm = {
  shoulder: Point
  elbow: Point
  hand: Point
  /** Bàn tay chỉ vào trong tới đây (toạ độ ngang ở tư thế nghỉ). Bắt chéo quá xa thì hình gãy, rối thật cũng không với tới. */
  inner: number
  /** Bàn tay chỉ xuống thấp tới đây */
  floor?: number
  /** Khoảng sát người mà bàn tay không đi vào, chỉ trượt vòng quanh mép. Dùng cho tay cầm đàn, để khuỷu không bao giờ phải lật. */
  keepOut?: Point & { radius: number }
  /** Khuỷu tự lật để luôn trĩu xuống và ra ngoài, cho tay áo không che mặt; không có thì gập một phía như hình gốc */
  freeElbow?: boolean
  /** Miếng vải nách, căng ra khi giơ tay */
  gusset: Stretch
  /** Miếng vải đỉnh vai, nối cổ áo với mặt trên bắp tay */
  yoke?: Stretch
}
/** Nếp vải ở khuỷu: xoay một phần góc gập, lấp khoảng hở giữa bắp tay và cẳng tay */
export type Fold = { joint: string; side: Side; share: number }
/** Phần treo lủng lẳng: khăn, váy, dải buộc đầu, chân. */
export type Hanging = {
  joint: string
  parent: string
  pivot: Point
  /** 0: luôn rủ thẳng xuống dù khớp mẹ xoay; 1: xoay theo khớp mẹ */
  follow: number
  rate: number
  damping: number
  /** Bị kéo ngược lại bao nhiêu khi khớp mẹ đi ngang */
  swing: number
  limit: number
}
/** Cây đàn dựng trên đùi: đáy đàn tựa ở `rest`, tay cầm cần đàn ở `grip`. Tay đi thì đàn ngả theo và tay trượt dọc cần;
    quá tầm thì đàn mới rời đùi, đi theo tay. Cả cây luôn liền một khối. */
export type Held = {
  joint: string
  side: Side
  on: string
  rest: Point
  grip: Point
  /** Tay trượt được bao xa về phía đầu đàn và về phía thùng đàn */
  slide: { up: number; down: number }
  /** Đàn ngả sang mỗi bên được bao nhiêu */
  tilt: { left: number; right: number }
}
/** Cây vĩ nằm trong tay `parent`, luôn tì lên cần của cây đàn `on`. `touch`: chỗ tì thấp nhất, tay kéo giơ cao thì chỗ tì lên theo. */
export type Bow = { joint: string; parent: string; pivot: Point; on: string; touch: Point; limit: number }
/** Tiếng nhạc cụ đi theo động tác, xem sound.ts */
export type Voice = 'zither' | 'drum' | 'fiddle'
export type Puppet = {
  id: string
  name: string
  voice: Voice
  /** Cách chơi, hiện lúc bắt đầu */
  tip: string
  /** Chỗ phát ra tiếng, để vòng sóng lan từ đó; không có thì lan từ bàn tay */
  instrument?: { joint: string; at: Point }
  face: { src: string; width: number; height: number }
  width: number
  height: number
  /** Xếp từ sau ra trước */
  parts: Part[]
  /** Bóng lệch màu của thiết kế, lớp xa trước */
  shadows: { x: number; y: number; opacity: number }[]
  waist: Point
  neck: Point
  arms: Record<Side, Arm>
  /** Đáy hình chìm dưới mép sân khấu bao nhiêu, để lúc nhấc và nghiêng hết cỡ không lộ chỗ hình bị cắt phẳng */
  sink: number
  lift: { up: number; down: number }
  hanging: Hanging[]
  held?: Held
  bow?: Bow
  folds?: Fold[]
}

/** Ma trận 2D theo thứ tự của CSS matrix(a, b, c, d, e, f) */
export type Matrix = readonly [number, number, number, number, number, number]
export type Pose = {
  joints: Record<string, Matrix>
  hands: Record<Side, Point>
  /** Chỗ mỗi tay đang nhắm tới, chưa qua khuỷu nên không rung khi khuỷu lật */
  aims: Record<Side, Point>
  /** Bắp tay đã giơ lên bao nhiêu so với thân, tính từ tư thế nghỉ; âm là hạ xuống */
  raised: Record<Side, number>
}

const multiply = (m: Matrix, n: Matrix): Matrix => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
]
export const apply = (m: Matrix, { x, y }: Point): Point => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] })
const turn = (angle: number, { x, y }: Point, dx = 0, dy = 0): Matrix => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return [cos, sin, -sin, cos, x - cos * x + sin * y + dx, y - sin * x - cos * y + dy]
}

/** Phần hai tay cùng làm: cùng đi một phía thì lấy tay đi ít hơn, một tay đứng yên hay ngược phía thì bằng 0 */
export const shared = (a: number, b: number) => (a * b > 0 ? Math.sign(a) * Math.min(Math.abs(a), Math.abs(b)) : 0)

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
/** Như clamp nhưng quá giới hạn thì ghì lại dần, thêm nhiều nhất `give`, chứ không khựng */
const yielding = (value: number, min: number, max: number, give: number) => {
  const inside = clamp(value, min, max)
  return inside + Math.sign(value - inside) * give * (1 - Math.exp(-Math.abs(value - inside) / give))
}
const heading = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x)
const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))
const angleOf = (m: Matrix) => Math.atan2(m[1], m[0])
/** Xoay một khớp góc `angle` rồi đặt điểm `from` của nó vào chỗ `to` */
const attach = (angle: number, from: Point, to: Point) => turn(angle, from, to.x - from.x, to.y - from.y)
const length = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const between = (a: Point, b: Point, share: number) => ({ x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share })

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

/** Các hệ số lò xo chỉnh trên cô múa quạt, cao 916 */
const TUNED_HEIGHT = 916
const STEP = 1 / 240
/** Cánh tay quay quanh vai nhanh nhất bao nhiêu radian mỗi giây */
const SWING = 12

/** Biến vị trí hai bàn tay thành dáng của con rối. Rối có trọng lượng: mọi thứ đi qua lò xo, đầu và váy trễ một nhịp. */
export class PuppetMotion {
  readonly #puppet: Puppet
  readonly #unit: number
  /** Chỗ hai tay đang được kéo tới, tính từ tư thế nghỉ. Buông ra thì từ từ về 0. */
  readonly #goals: Record<Side, Point> = { left: { x: 0, y: 0 }, right: { x: 0, y: 0 } }
  readonly #moves: Record<Side, [Spring, Spring]>
  /** 1: tay đang có người giữ, đứng đúng chỗ người chỉ; 0: tay buông, đi theo thân */
  readonly #grips = { left: new Spring(0, 9), right: new Spring(0, 9) }
  #x = new Spring(0, 15)
  #y = new Spring(0, 16)
  #lean = new Spring(0, 10, 0.8)
  #head = new Spring(0, 8, 0.35)
  /** Khuỷu gập về bên nào: -1 hoặc 1, ở giữa là đang lật */
  readonly #elbows: Record<Side, { goal: number; spring: Spring }>
  readonly #headings: Partial<Record<Side, number>> = {}
  #hanging: { spring: Spring; last: number | null }[]
  #held = new Spring(0, 34)
  #bow = new Spring(0, 36)
  #clock = 0
  // Máy giảm chuyển động: rối chỉ động khi có người điều khiển
  readonly #breathes = !matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(puppet: Puppet) {
    const { left, right } = puppet.arms
    this.#puppet = puppet
    this.#unit = puppet.height / TUNED_HEIGHT
    const springs = (): [Spring, Spring] => [new Spring(0, 34), new Spring(0, 34)]
    this.#moves = { left: springs(), right: springs() }
    const elbow = ({ shoulder, elbow, hand }: Arm) => {
      const rest = Math.sign(wrap(heading(shoulder, elbow) - heading(shoulder, hand)))
      return { goal: rest, spring: new Spring(rest, 10) }
    }
    this.#elbows = { left: elbow(left), right: elbow(right) }
    this.#hanging = puppet.hanging.map(({ rate, damping }) => ({ spring: new Spring(0, rate, damping), last: null }))
  }

  /** Kéo tay rối tới một điểm trên sân khấu (đơn vị rối, gốc ở chỗ rối đứng) thì ứng với độ lệch nào */
  toHand(side: Side, { x, y }: Point): Point {
    const { arms, height } = this.#puppet
    return { x: (x - arms[side].hand.x) / height, y: (y - arms[side].hand.y) / height }
  }

  /** `limit`: rối được đi sang mỗi bên bao xa */
  step(hands: Hands, seconds: number, limit: number): Pose {
    const dt = Math.min(seconds, 0.1)
    for (const side of ['left', 'right'] as const) {
      const goal = this.#goals[side]
      const fade = Math.exp(-dt / 0.45)
      this.#goals[side] = hands[side] ?? { x: goal.x * fade, y: goal.y * fade }
    }
    // Chia nhỏ bước để lò xo không vọt khi máy vẽ chậm
    const steps = Math.max(1, Math.ceil(dt / STEP))
    for (let i = 0; i < steps; i++) this.#advance(hands, dt / steps, limit)
    this.#clock += dt
    return this.#pose(dt, steps)
  }

  #advance(hands: Hands, dt: number, limit: number) {
    const { height, lift, arms } = this.#puppet
    const place = (side: Side) => {
      const [x, y] = this.#moves[side]
      this.#grips[side].step(hands[side] ? 1 : 0, dt)
      return { x: x.step(this.#goals[side].x, dt), y: y.step(this.#goals[side].y, dt) }
    }
    const left = place('left')
    const right = place('right')

    // Thân chỉ đi khi cả hai tay cùng đi, hoặc khi một tay kéo quá tầm với
    const drag = (side: Side, move: Point, stand: number) => {
      const { shoulder, elbow, hand } = arms[side]
      const [x, y] = [hand.x + move.x * height - shoulder.x - stand, hand.y + move.y * height - shoulder.y]
      const far = Math.hypot(x, y)
      return x * Math.max(0, 1 - (length(shoulder, elbow) + length(elbow, hand)) / Math.max(far, 1))
    }
    let stand = shared(left.x, right.x) * height
    // Tìm chỗ đứng mà hai tay đỡ bị kéo căng nhất: tay này kéo thì tay kia giữ lại
    for (let i = 0; i < 3; i++) stand += (drag('left', left, stand) + drag('right', right, stand)) * 0.45
    const tilt = right.y - left.y
    const speed = this.#x.speed / this.#unit
    this.#x.step(clamp(stand, -limit, limit), dt)
    this.#y.step(clamp(shared(left.y, right.y) * height * 0.33, -lift.up, lift.down), dt)
    this.#lean.step(clamp(tilt * 0.24 + speed * 0.00006, -0.16, 0.16), dt)
    this.#head.step(clamp(-speed * 0.00028 + tilt * 0.1, -0.24, 0.24), dt)
  }

  #pose(dt: number, steps: number): Pose {
    const { waist, neck, arms, hanging, held, bow, folds = [] } = this.#puppet
    // Nhịp thở rất nhẹ để rối không đứng đờ khi không ai điều khiển
    const breath = this.#breathes ? Math.sin(this.#clock * 1.7) : 0
    const root = turn(this.#lean.value * 0.45, waist, this.#x.value, this.#y.value + breath * 2)
    const body = multiply(root, turn(this.#lean.value * 0.55, waist))
    const left = this.#arm('left', body, breath, dt, steps)
    const right = this.#arm('right', body, -breath, dt, steps)
    const joints: Record<string, Matrix> = {
      root,
      body,
      ground: [1, 0, 0, 1, this.#x.value, this.#y.value],
      head: multiply(body, turn(this.#head.value + breath * 0.012, neck)),
      'upper-left': left.upper,
      'cap-left': left.cap,
      'fore-left': left.fore,
      'upper-right': right.upper,
      'cap-right': right.cap,
      'fore-right': right.fore,
    }

    for (const { joint, side, share } of folds) joints[joint] = (side === 'left' ? left : right).fold(share)

    hanging.forEach(({ joint, parent, pivot, follow, swing, limit }, index) => {
      const state = this.#hanging[index]
      const at = apply(joints[parent], pivot)
      const speed = state.last === null || dt === 0 ? 0 : (at.x - state.last) / dt / this.#unit
      state.last = at.x
      const goal = Math.sin(angleOf(joints[parent])) * follow + clamp(speed * swing, -limit, limit) + breath * 0.008
      for (let i = 0; i < steps; i++) state.spring.step(goal, dt / steps)
      joints[joint] = attach(state.spring.value, pivot, at)
    })

    /** Tay đang cầm ở quãng nào của cần đàn, tính từ đáy: 1 là như tư thế nghỉ */
    let along = 1
    if (held) {
      const { rest, grip, slide, tilt } = held
      const at = apply(joints[`fore-${held.side}`], grip)
      const lap = apply(joints[held.on], rest)
      const full = length(grip, rest)
      const goal = yielding(wrap(heading(lap, at) - heading(rest, grip)), -tilt.left, tilt.right, 0.12)
      for (let i = 0; i < steps; i++) this.#held.step(goal, dt / steps)
      along = yielding(length(lap, at), full - slide.down, full + slide.up, 24) / full
      joints[held.joint] = attach(this.#held.value, between(rest, grip, along), at)
    }

    if (bow && held) {
      const at = apply(joints[bow.parent], bow.pivot)
      // Tì vào chỗ gần tay kéo nhất trên đoạn dây từ thùng đàn lên tới dưới bàn tay kia
      const low = apply(joints[bow.on], bow.touch)
      const high = apply(joints[bow.on], held.grip)
      const room = Math.max(0, along - length(bow.touch, held.rest) / length(held.grip, held.rest) - 0.28)
      const near = ((at.x - low.x) * (high.x - low.x) + (at.y - low.y) * (high.y - low.y)) / length(high, low) ** 2
      const touch = between(low, high, clamp(near, 0, room))
      // Tay sát dây đàn quá thì hướng vĩ không xác định, giữ nguyên hướng cũ
      if (length(at, touch) > 70) {
        const goal = clamp(wrap(heading(at, touch) - heading(bow.pivot, bow.touch)), -bow.limit, bow.limit)
        for (let i = 0; i < steps; i++) this.#bow.step(goal, dt / steps)
      }
      joints[bow.joint] = attach(this.#bow.value, bow.pivot, at)
    }

    return {
      joints,
      hands: { left: apply(left.fore, arms.left.hand), right: apply(right.fore, arms.right.hand) },
      aims: { left: left.target, right: right.target },
      raised: { left: left.raised, right: right.raised },
    }
  }

  /** Gập vai và khuỷu sao cho bàn tay rối tới đúng chỗ tay người chỉ */
  #arm(side: Side, body: Matrix, breath: number, dt: number, steps: number) {
    const { height } = this.#puppet
    const { shoulder, elbow, hand, inner, floor = Infinity, keepOut, freeElbow } = this.#puppet.arms[side]
    const [x, y] = this.#moves[side]
    const loose = 1 - this.#grips[side].value
    const target = {
      x: hand.x + x.value * height + this.#x.value * loose,
      y: hand.y + y.value * height + this.#y.value * loose + breath * 4,
    }

    const pivot = apply(body, shoulder)
    const [a, b] = [length(shoulder, elbow), length(elbow, hand)]
    // Chừa một chút để tay không duỗi thẳng đơ hay gập sát
    const out = side === 'left' ? -1 : 1
    const edge = inner + this.#x.value
    let held = {
      x: yielding(target.x, out > 0 ? edge : -Infinity, out > 0 ? Infinity : edge, 40),
      y: yielding(target.y, -Infinity, floor + this.#y.value, 40),
    }
    if (keepOut) {
      const centre = { x: pivot.x + keepOut.x - shoulder.x, y: pivot.y + keepOut.y - shoulder.y }
      held = between(centre, held, Math.max(1, keepOut.radius / Math.max(length(centre, held), 1)))
    }
    const reach = clamp(length(pivot, held), Math.abs(a - b) + 22, (a + b) * 0.995)
    const bend = Math.acos(clamp((a * a + reach * reach - b * b) / (2 * a * reach), -1, 1))
    const wrist = Math.acos(clamp((b * b + reach * reach - a * a) / (2 * b * reach), -1, 1))
    // Tay đi sát qua vai thì hướng đổi phắt sang phía đối diện: quay dần qua, nếu không bàn tay văng đi
    const last = this.#headings[side] ?? heading(pivot, held)
    const swing = SWING * dt
    const toTarget = last + clamp(wrap(heading(pivot, held) - last), -swing, swing)
    this.#headings[side] = toTarget
    const fold = this.#elbows[side]
    if (freeElbow) {
      // Cộng thêm một chút về phía này: tay giơ vắt qua đầu thì khuỷu vẫn ở ngoài, tay áo không che mặt
      const outside = Math.cos(toTarget) - Math.sin(toTarget) * out + 0.25 * out
      // Chừa khoảng giữa để tay ở lưng chừng không làm khuỷu lật qua lật lại. Tay càng gập thì cú lật càng vung xa, nên chừa rộng hơn
      if (Math.abs(outside) > 0.1 + (1 - reach / (a + b))) fold.goal = Math.sign(outside)
      for (let i = 0; i < steps; i++) fold.spring.step(fold.goal, dt / steps)
    }
    const upperAngle = toTarget + bend * fold.spring.value
    const joint = { x: pivot.x + Math.cos(upperAngle) * a, y: pivot.y + Math.sin(upperAngle) * a }
    const upper = wrap(upperAngle - heading(shoulder, elbow))
    // Tay giơ được hơn nửa vòng, nên lấy khoảng góc lệch về phía đó để không nhảy từ 180 sang -180 độ
    const raised = wrap((upper - angleOf(body)) * -out - 1.2) + 1.2
    // Khuỷu đang lật thì tay vươn thẳng ra rồi gập lại, đừng tính hướng cẳng tay từ hai điểm: có lúc chúng trùng nhau
    const fore = wrap(toTarget - wrist * fold.spring.value - heading(elbow, hand))
    return {
      upper: attach(upper, shoulder, pivot),
      cap: attach(upper + raised * out * 0.5, shoulder, pivot),
      raised,
      fore: attach(fore, elbow, joint),
      fold: (share: number) => attach(upper + wrap(fore - upper) * share, elbow, joint),
      target,
    }
  }
}
