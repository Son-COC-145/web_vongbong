import type { Hands, Side } from './hands'
import { shared } from './rig'

/** Hai tay giữ yên chừng này mili giây là xong; một tay thì chờ lâu hơn, vì có thể tay kia đang giơ lên */
const BOTH = 800
const ALONE = 2200
/** Tay cứ cử động mãi thì sau chừng này cũng bắt đầu, lấy vị trí trung bình */
const RESTLESS = 4000
/** Tay xê dịch dưới mức này (theo chiều cao khung hình) vẫn coi là yên */
const STILL = 0.05
/** Tay người đi một lòng bàn tay (cổ tay tới gốc ngón giữa, khoảng 9 cm) thì tay rối đi bấy nhiêu phần chiều cao của nó */
const REACH = 0.24
/** Hai tay cùng đi ngang thì rối đi xa hơn tay, để tới được hai bên sân khấu */
const STRIDE = 0.7

const SIDES: Side[] = ['left', 'right']

/** Căn theo người chơi: chỗ hai tay giơ lên thoải mái ứng với tư thế nghỉ của con rối, và tầm với tính theo cỡ bàn tay,
    nên ngồi lệch, thấp hay xa camera đều điều khiển như nhau. */
export class Centering {
  #start: Hands = { left: null, right: null }
  #since = 0
  #seen: number | null = null
  #sums = { left: { x: 0, y: 0, count: 0 }, right: { x: 0, y: 0, count: 0 } }
  #gain = 1
  #rest: Record<Side, { x: number; y: number }> | null = null

  get done() {
    return this.#rest !== null
  }

  /** Trả về phần đã căn được, 0–1 */
  watch(palms: Hands, size: number, time: number) {
    const seen = SIDES.filter((side) => palms[side])
    const moved = SIDES.some((side) => {
      const [now, before] = [palms[side], this.#start[side]]
      return !now !== !before || (now && before && Math.hypot(now.x - before.x, now.y - before.y) > STILL)
    })
    if (moved || !seen.length) {
      this.#start = palms
      this.#since = time
    }
    if (!seen.length) {
      this.#seen = null
      for (const side of SIDES) this.#sums[side] = { x: 0, y: 0, count: 0 }
      return 0
    }
    this.#seen ??= time
    for (const side of seen) {
      const sum = this.#sums[side]
      sum.x += palms[side]!.x
      sum.y += palms[side]!.y
      sum.count++
    }

    const still = (time - this.#since) / (seen.length === 2 ? BOTH : ALONE)
    const progress = Math.min(1, Math.max(still, (time - this.#seen) / RESTLESS))
    if (progress === 1) {
      const middle = (side: Side) => {
        const { x, y, count } = this.#sums[side]
        return palms[side] && { x: x / count, y: y / count }
      }
      const { left, right } = still >= 1 ? palms : { left: middle('left'), right: middle('right') }
      const gap = size * 4
      this.#gain = Math.min(Math.max(REACH / size, 1), 2.6)
      this.#rest = {
        left: left ?? { x: right!.x - gap, y: right!.y },
        right: right ?? { x: left!.x + gap, y: left!.y },
      }
    }
    return progress
  }

  /** Đổi vị trí tay trên khung hình thành độ lệch khỏi tư thế nghỉ của con rối */
  apply(palms: Hands): Hands {
    const rest = this.#rest
    if (!rest) return { left: null, right: null }
    const move = (side: Side) => {
      const at = palms[side]
      return at && { x: (at.x - rest[side].x) * this.#gain, y: (at.y - rest[side].y) * this.#gain }
    }
    const [left, right] = [move('left'), move('right')]
    const extra = left && right ? shared(left.x, right.x) * STRIDE : 0
    return { left: left && { x: left.x + extra, y: left.y }, right: right && { x: right.x + extra, y: right.y } }
  }
}
