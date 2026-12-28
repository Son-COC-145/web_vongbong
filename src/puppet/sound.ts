import type { Point } from './handWorker'
import type { Hands, Side } from './hands'
import type { Voice } from './rig'
import type { Scene } from './show'

// Tiếng trống và đàn tranh làm bằng puppet-sounds.py (nguồn: .claude/rules/assets.md). Tiếng nhị tổng hợp ở dưới.
const files = import.meta.glob<string>('../assets/puppet/sound/*.mp3', { eager: true, query: '?url', import: 'default' })

// Thang năm cung của bộ mẫu đàn tranh (số nốt MIDI), nên gảy hay kéo kiểu gì cũng thuận tai
const SCALE = [54, 56, 59, 61, 63, 66, 68, 71, 73, 75, 78, 80]
const SIDES: Side[] = ['left', 'right']

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
const pitchOf = (note: number) => 440 * 2 ** ((note - 69) / 12)
/** Tay càng cao thì nốt càng cao. `y` tính theo chiều cao con rối, từ `low` lên `high`. */
const rung = (y: number, low: number, high: number, count: number) => clamp((low - y) / (low - high), 0, 1) * (count - 1)

/** Bàn tay rối trên sân khấu. Đơn vị là chiều cao con rối, nên rối nào cũng dùng chung các ngưỡng. */
type Move = {
  x: number
  y: number
  /** Quãng đường từ khung trước */
  travel: number
  speed: number
  /** Tốc độ đi xuống */
  fall: number
}

interface Instrument {
  /** Chỉ gồm những tay đang có người điều khiển */
  play(moves: Partial<Record<Side, Move>>, stroke: number, dt: number): void
  /** Không ai điều khiển, hoặc đang đổi con rối */
  rest(): void
}

/** Cô múa quạt: tay lướt tới đâu, dây đàn tranh ngân tới đó. Vẩy quạt nhanh thành một chuỗi nốt. */
class Zither implements Instrument {
  readonly #pluck: (note: number, volume: number, pan: number) => void
  #hands: Record<Side, { way: number; wait: number; last: number }> = {
    left: { way: 0, wait: 0, last: -1 },
    right: { way: 0, wait: 0, last: -1 },
  }

  constructor(pluck: (note: number, volume: number, pan: number) => void) {
    this.#pluck = pluck
  }

  play(moves: Partial<Record<Side, Move>>, _stroke: number, dt: number) {
    for (const side of SIDES) {
      const move = moves[side]
      const hand = this.#hands[side]
      hand.wait -= dt
      if (!move || move.speed < 0.3) {
        hand.way = 0
        continue
      }
      hand.way += move.travel
      if (hand.way < 0.085 || hand.wait > 0) continue
      // Tay trái giữ các dây trầm, tay phải các dây cao
      let string = Math.round(rung(move.y, 0.72, 0.02, 8)) + (side === 'left' ? 0 : 4)
      if (string === hand.last) string += string === 11 || (string > 0 && move.x < 0.5) ? -1 : 1
      hand.last = string
      hand.way = 0
      hand.wait = 0.075
      this.#pluck(SCALE[string], clamp(0.25 + move.speed * 0.3, 0, 0.9), side === 'left' ? -0.35 : 0.35)
    }
  }

  rest() {}
}

/** Rối đánh trống: tay vung xuống rồi khựng lại là một tiếng. Tay phải gõ mặt trống (tùng), tay trái gõ tang trống (cắc). */
class Drum implements Instrument {
  readonly #hit: (side: Side, volume: number) => void
  #hands: Record<Side, { peak: number; ready: boolean }> = {
    left: { peak: 0, ready: true },
    right: { peak: 0, ready: true },
  }

  constructor(hit: (side: Side, volume: number) => void) {
    this.#hit = hit
  }

  play(moves: Partial<Record<Side, Move>>) {
    for (const side of SIDES) {
      const hand = this.#hands[side]
      const fall = moves[side]?.fall ?? 0
      if (fall < 0.2) {
        hand.ready = true
        hand.peak = 0
      } else if (hand.ready) {
        hand.peak = Math.max(hand.peak, fall)
        if (hand.peak > 0.65 && fall < hand.peak * 0.6) {
          hand.ready = false
          this.#hit(side, clamp(0.25 + hand.peak * 0.32, 0, 1))
        }
      }
    }
  }

  rest() {
    this.play({})
  }
}

/** Rối kéo nhị: cây vĩ đi nhanh thì tiếng to và sáng, dừng thì tắt; tay cầm đàn lên cao thì nốt cao. */
class Fiddle implements Instrument {
  readonly #context: BaseAudioContext
  readonly #pitch: ConstantSourceNode
  readonly #vibrato: GainNode
  readonly #tone: BiquadFilterNode
  readonly #bow: GainNode
  readonly #onNote: (volume: number) => void
  #wave = 0
  #level = 0
  #step = 4
  #held = 0

  constructor(context: BaseAudioContext, output: AudioNode, onNote: (volume: number) => void) {
    this.#context = context
    this.#onNote = onNote
    const gain = (value: number) => new GainNode(context, { gain: value })

    // Dây rung: hoạ âm giảm dần, khuyết ở chỗ cây vĩ tì lên dây
    const size = 40
    const waves = Float32Array.from({ length: size }, (_, n) => (n ? (Math.abs(Math.sin(n * Math.PI * 0.13)) + 0.12) / n ** 0.9 : 0))
    const string = new OscillatorNode(context, { periodicWave: new PeriodicWave(context, { real: new Float32Array(size), imag: waves }), frequency: 0 })
    this.#pitch = new ConstantSourceNode(context, { offset: pitchOf(SCALE[7]) })
    this.#pitch.connect(string.frequency)

    // Ngón tay nhấn rung, thêm chút xê dịch cho khỏi đều như máy
    const wobble = new OscillatorNode(context, { frequency: 5.6 })
    this.#vibrato = gain(0)
    wobble.connect(this.#vibrato).connect(string.detune)
    const drift = new OscillatorNode(context, { frequency: 0.73 })
    drift.connect(gain(5)).connect(string.detune)

    // Tiếng xát của lông vĩ
    const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const hair = new AudioBufferSourceNode(context, { buffer: noise, loop: true })
    const rasp = new BiquadFilterNode(context, { type: 'bandpass', frequency: 2600, Q: 0.7 })

    // Bầu đàn nhỏ bịt da: vang ở vài dải cố định nên tiếng hơi nghẹt mũi
    this.#tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 1500, Q: 0.3 })
    this.#bow = gain(0)
    let body: AudioNode = this.#tone
    for (const [frequency, Q, boost] of [
      [480, 2.2, 7],
      [1150, 2.6, 8],
      [2500, 2.4, 6],
    ]) {
      body = body.connect(new BiquadFilterNode(context, { type: 'peaking', frequency, Q, gain: boost }))
    }
    string.connect(gain(0.32)).connect(this.#tone)
    hair.connect(rasp).connect(gain(0.05)).connect(this.#tone)
    body
      .connect(new BiquadFilterNode(context, { type: 'highpass', frequency: 220 }))
      .connect(this.#bow)
      .connect(output)
    for (const source of [string, this.#pitch, wobble, drift, hair]) source.start()
  }

  play({ left, right }: Partial<Record<Side, Move>>, stroke: number, dt: number) {
    const now = this.#context.currentTime
    const goal = right ? clamp((stroke - 0.06) / 1.1, 0, 1) ** 0.7 : 0
    // Vĩ đổi chiều thì khựng một thoáng, tiếng chỉ hẹp lại chứ không đứt
    this.#level += (goal - this.#level) * (1 - Math.exp(-dt / (goal > this.#level ? 0.05 : 0.16)))

    // Tiếng kéo dài thì sóng lan đều đều, kéo mạnh thì dồn hơn
    this.#wave += dt * this.#level
    if (this.#wave > 0.28) {
      this.#wave = 0
      this.#onNote(this.#level)
    }

    const place = rung(left?.y ?? 0.33, 0.62, 0.05, 9)
    // Phải lệch hẳn sang nốt khác mới đổi, để tay run không làm tiếng nhảy qua nhảy lại
    if (Math.abs(place - this.#step) > 0.65) {
      this.#step = Math.round(place)
      this.#held = 0
    }
    this.#held += dt
    this.#pitch.offset.setTargetAtTime(pitchOf(SCALE[this.#step + 3]), now, 0.035)
    this.#vibrato.gain.setTargetAtTime(clamp((this.#held - 0.18) * 60, 0, 22), now, 0.08)
    this.#tone.frequency.setTargetAtTime(1300 + this.#level * 3200, now, 0.03)
    this.#bow.gain.cancelScheduledValues(now)
    this.#bow.gain.setTargetAtTime(this.#level * 0.5, now, 0.02)
    // Trang ngừng vẽ (đổi thẻ, máy treo) thì tiếng tự tắt chứ không kéo dài mãi
    this.#bow.gain.setTargetAtTime(0, now + 0.25, 0.06)
  }

  rest() {
    this.#level = 0
    this.#bow.gain.cancelScheduledValues(this.#context.currentTime)
    this.#bow.gain.setTargetAtTime(0, this.#context.currentTime, 0.05)
  }
}

/** Tiếng nhạc cụ theo động tác của con rối. Phải tạo trong một cú bấm, nếu không trình duyệt chặn tiếng. */
export class PuppetSound {
  readonly #context = new AudioContext({ latencyHint: 'interactive' })
  readonly #volume = new GainNode(this.#context)
  readonly #room: ConvolverNode
  readonly #samples = new Map<string, AudioBuffer>()
  readonly #instruments: Record<Voice, Instrument>
  #scene: Scene['puppet'] | null = null
  #last: Partial<Record<Side, Point & { since: number; speed: Point }>> = {}
  #turn = 0

  /** `onNote` được gọi mỗi lần có tiếng, để vẽ vòng sóng */
  constructor(onNote: (side: Side, volume: number) => void) {
    const context = this.#context
    const limiter = new DynamicsCompressorNode(context, { threshold: -10, ratio: 8, attack: 0.002, release: 0.15 })
    this.#volume.connect(limiter).connect(context.destination)
    this.#room = new ConvolverNode(context, { buffer: this.#echo() })
    this.#room.connect(new GainNode(context, { gain: 0.3 })).connect(this.#volume)

    const stage = new GainNode(context)
    this.#wire(stage, 0.6)
    this.#instruments = {
      zither: new Zither((note, volume, pan) => {
        this.#pluck(note, volume, pan)
        onNote(pan < 0 ? 'left' : 'right', volume)
      }),
      drum: new Drum((side, volume) => {
        this.#hit(side, volume)
        onNote(side, volume)
      }),
      fiddle: new Fiddle(context, stage, (volume) => onNote('right', volume)),
    }
    for (const [path, url] of Object.entries(files)) void this.#load(path.replace(/.*\/|\.mp3$/g, ''), url)
  }

  start() {
    this.#context.resume().catch(() => {})
  }

  pause() {
    for (const instrument of Object.values(this.#instruments)) instrument.rest()
    this.#last = {}
    this.#context.suspend().catch(() => {})
  }

  close() {
    this.#context.close().catch(() => {})
  }

  set muted(muted: boolean) {
    this.#volume.gain.setTargetAtTime(muted ? 0 : 1, this.#context.currentTime, 0.03)
  }

  /** Gọi mỗi khung hình. `scene` trống là chưa có con rối nào đang diễn. */
  follow(scene: Scene | null, hands: Hands, dt: number) {
    if (this.#context.state !== 'running' || dt <= 0) return
    if (scene?.puppet !== this.#scene) {
      if (this.#scene) this.#instruments[this.#scene.voice].rest()
      this.#scene = scene?.puppet ?? null
      this.#last = {}
    }
    if (!scene) return

    const { puppet, pose } = scene
    const moves: Partial<Record<Side, Move>> = {}
    for (const side of SIDES) {
      if (!hands[side]) {
        delete this.#last[side]
        continue
      }
      const x = pose.aims[side].x / puppet.height
      const y = pose.aims[side].y / puppet.height
      const last = this.#last[side] ?? { x, y, since: 0, speed: { x: 0, y: 0 } }
      const smooth = 1 - Math.exp(-dt / 0.02)
      const speed = {
        x: last.speed.x + ((x - last.x) / dt - last.speed.x) * smooth,
        y: last.speed.y + ((y - last.y) / dt - last.speed.y) * smooth,
      }
      const since = last.since + dt
      this.#last[side] = { x, y, since, speed }
      // Tay vừa hiện ra trước camera thì tay rối phải chạy tới đó, chưa phải là đang chơi đàn
      if (since > 0.3) moves[side] = { x, y, travel: Math.hypot(x - last.x, y - last.y), speed: Math.hypot(speed.x, speed.y), fall: speed.y }
    }
    // Vĩ kéo qua dây: tay này đi so với tay kia
    const [a, b] = [this.#last.left?.speed ?? { x: 0, y: 0 }, this.#last.right?.speed ?? { x: 0, y: 0 }]
    this.#instruments[puppet.voice].play(moves, Math.hypot(b.x - a.x, b.y - a.y), dt)
  }

  async #load(name: string, url: string) {
    try {
      const response = await fetch(url)
      this.#samples.set(name, await this.#context.decodeAudioData(await response.arrayBuffer()))
    } catch {
      // Thiếu một tiếng thì vẫn múa được, chỉ im ở tiếng đó
    }
  }

  /** Nối ra loa, kèm một phần đi qua tiếng vang của khán phòng */
  #wire(node: AudioNode, echo: number) {
    node.connect(this.#volume)
    node.connect(new GainNode(this.#context, { gain: echo })).connect(this.#room)
  }

  #echo() {
    const { sampleRate } = this.#context
    const buffer = this.#context.createBuffer(2, sampleRate * 1.4, sampleRate)
    for (const channel of [0, 1]) {
      const samples = buffer.getChannelData(channel)
      let soft = 0
      for (let i = 0; i < samples.length; i++) {
        // Tiếng vang mất dần phần chói trước
        soft += (Math.random() * 2 - 1 - soft) * (0.55 - (0.4 * i) / samples.length)
        samples[i] = soft * Math.exp((-5 * i) / samples.length)
      }
    }
    return buffer
  }

  #strike(name: string, volume: number, rate: number, pan: number, echo: number) {
    const buffer = this.#samples.get(name)
    if (!buffer) return
    const source = new AudioBufferSourceNode(this.#context, { buffer, playbackRate: rate })
    const level = new GainNode(this.#context, { gain: volume })
    source.connect(level)
    this.#wire(level.connect(new StereoPannerNode(this.#context, { pan })), echo)
    source.start()
  }

  #pluck(note: number, volume: number, pan: number) {
    const names = [...this.#samples.keys()].filter((name) => name.startsWith('zither-'))
    if (!names.length) return
    const near = names.map((name) => Number(name.slice(7))).reduce((a, b) => (Math.abs(b - note) < Math.abs(a - note) ? b : a))
    this.#strike(`zither-${near}`, volume * 0.55, 2 ** ((note - near) / 12), pan, 0.7)
  }

  #hit(side: Side, volume: number) {
    // Hai bản thu luân phiên và cao độ lệch chút xíu, để gõ dồn không nghe như máy
    this.#turn = 1 - this.#turn
    const rate = 0.98 + Math.random() * 0.04
    if (side === 'right') this.#strike(`drum-${this.#turn + 1}`, volume, rate, 0.1, 0.5)
    else this.#strike(`rim-${this.#turn + 1}`, volume * 0.6, rate, -0.2, 0.4)
  }
}
