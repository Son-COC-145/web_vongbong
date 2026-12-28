import type { Point } from './handWorker'

export type Side = 'left' | 'right'
/** Vị trí hai lòng bàn tay trên khung hình soi gương, 0–1. null là không thấy tay đó. */
export type Hands = Record<Side, Point | null>

/** Lọc One Euro: tay đứng yên thì lọc mạnh cho hết rung, tay đi nhanh thì lọc nhẹ cho khỏi trễ. */
class SmoothValue {
  #value = 0
  #speed = 0
  #time = -1

  next(raw: number, time: number) {
    const dt = (time - this.#time) / 1000
    if (this.#time < 0 || dt > 0.4) {
      this.#value = raw
      this.#speed = 0
    } else if (dt > 0) {
      const blend = (cutoff: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt))
      this.#speed += ((raw - this.#value) / dt - this.#speed) * blend(1)
      this.#value += (raw - this.#value) * blend(1.6 + 9 * Math.abs(this.#speed))
    }
    this.#time = time
    return this.#value
  }
}

// Cổ tay và gốc bốn ngón: phần ít đổi nhất khi nắm hay xoè tay
const PALM = [0, 5, 9, 13, 17]
/** Mất dấu dưới chừng này mili giây thì coi như tay vẫn ở chỗ cũ. */
const HOLD = 250

const palmOf = (hand: Point[]): Point => ({
  x: PALM.reduce((sum, i) => sum + hand[i].x, 0) / PALM.length,
  y: PALM.reduce((sum, i) => sum + hand[i].y, 0) / PALM.length,
})
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

/** Quyết định bàn tay nào kéo tay rối nào. Lúc mới thấy thì theo vị trí trái/phải trên màn hình; sau đó bám theo
    bàn tay cũ, nên hai tay bắt chéo nhau thì rối cũng bắt chéo chứ không đổi tay đột ngột. */
export class HandSides {
  #last: Record<Side, { at: Point; seen: number; smooth: Point } | null> = { left: null, right: null }
  #smooth = { left: [new SmoothValue(), new SmoothValue()], right: [new SmoothValue(), new SmoothValue()] }

  update(found: Point[][], time: number): Hands {
    for (const side of ['left', 'right'] as const) {
      const last = this.#last[side]
      if (last && time - last.seen > HOLD) this.#last[side] = null
    }
    const palms = found.slice(0, 2).map(palmOf)
    for (const [side, at] of this.#assign(palms)) {
      const [x, y] = this.#smooth[side]
      this.#last[side] = { at, seen: time, smooth: { x: x.next(at.x, time), y: y.next(at.y, time) } }
    }
    return { left: this.#last.left?.smooth ?? null, right: this.#last.right?.smooth ?? null }
  }

  #assign(palms: Point[]): [Side, Point][] {
    const { left, right } = this.#last
    if (palms.length === 0) return []
    if (palms.length === 1) {
      const [palm] = palms
      if (left && right) return [[distance(palm, left.at) <= distance(palm, right.at) ? 'left' : 'right', palm]]
      if (left && distance(palm, left.at) < 0.25) return [['left', palm]]
      if (right && distance(palm, right.at) < 0.25) return [['right', palm]]
      return [[palm.x < 0.5 ? 'left' : 'right', palm]]
    }
    const [a, b] = palms
    let straight = a.x <= b.x
    if (left && right) {
      straight = distance(a, left.at) + distance(b, right.at) <= distance(a, right.at) + distance(b, left.at)
    }
    return straight ? [['left', a], ['right', b]] : [['left', b], ['right', a]]
  }
}
