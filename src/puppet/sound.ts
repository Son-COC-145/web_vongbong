import type { Point } from './handWorker'
import type { Hands, Side } from './hands'
import type { Voice } from './rig'
import type { Scene } from './show'
import erhuLoops from '../assets/puppet/sound/erhu.json'

// Tiếng thu thật, làm bằng puppet-sounds.py (nguồn: .claude/rules/assets.md)
const files = import.meta.glob<string>('../assets/puppet/sound/*.mp3', { eager: true, query: '?url', import: 'default' })

// Thang năm cung của bộ mẫu đàn tranh (số nốt MIDI), nên gảy kiểu gì cũng thuận tai
const SCALE = [54, 56, 59, 61, 63, 66, 68, 71, 73, 75, 78, 80]
const SIDES: Side[] = ['left', 'right']

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)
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

/** Đoạn giữa của mỗi nốt đàn nhị lặp được mãi, [đầu, cuối] tính bằng giây */
const LOOPS = new Map(Object.entries(erhuLoops).map(([note, [start, end]]) => [Number(note), { start, end }]))

/** Câu nhạc của rối nhị: [nốt MIDI, số giây khi kéo đều tay]. Chỉ dùng các nốt có bản thu. */
const TUNE = [
  [69, 1.32], [71, 0.44], [74, 0.88], [71, 0.88], [69, 0.88], [67, 0.44], [69, 0.44], [64, 1.76],
  [67, 0.88], [69, 0.44], [71, 0.44], [69, 0.88], [67, 0.44], [64, 0.44], [62, 2.64],
]

type Bowed = { note: number; source: AudioBufferSourceNode; level: GainNode }

/** Rối kéo nhị: cây vĩ đi tới đâu giai điệu ra tới đó, dừng tay thì nhạc ngân rồi tắt, kéo tiếp thì chơi tiếp. */
class Fiddle implements Instrument {
  readonly #context: BaseAudioContext
  readonly #sample: (note: number) => AudioBuffer | undefined
  readonly #vibrato: GainNode
  readonly #tone: BiquadFilterNode
  readonly #bow: GainNode
  readonly #onNote: (volume: number) => void
  #voice: Bowed | null = null
  #wave = 0
  #level = 0
  #step = 0
  /** Đã kéo được bao lâu trong nốt đang chơi */
  #held = 0

  constructor(context: BaseAudioContext, output: AudioNode, sample: (note: number) => AudioBuffer | undefined, onNote: (volume: number) => void) {
    this.#context = context
    this.#sample = sample
    this.#onNote = onNote
    // Ngón tay nhấn rung
    const wobble = new OscillatorNode(context, { frequency: 5.2 })
    this.#vibrato = new GainNode(context, { gain: 0 })
    wobble.connect(this.#vibrato)
    wobble.start()
    this.#tone = new BiquadFilterNode(context, { type: 'lowpass', frequency: 3000, Q: 0.3 })
    this.#bow = new GainNode(context, { gain: 0 })
    this.#tone.connect(this.#bow).connect(output)
  }

  /** Sang nốt `note`. Đang kéo dở thì vuốt từ nốt cũ sang, không thì nghe cả lúc vĩ bắt vào dây. */
  #sound(note: number) {
    const buffer = this.#sample(note)
    const loop = LOOPS.get(note)
    if (!buffer || !loop) return
    const now = this.#context.currentTime
    const before = this.#voice
    const source = new AudioBufferSourceNode(this.#context, { buffer, loop: true, loopStart: loop.start, loopEnd: loop.end })
    const level = new GainNode(this.#context, { gain: before ? 0 : 1 })
    this.#vibrato.connect(source.playbackRate)
    source.connect(level).connect(this.#tone)
    if (before) {
      const slide = clamp(before.note - note, -3, 3)
      source.playbackRate.setValueAtTime(2 ** (slide / 12), now)
      source.playbackRate.exponentialRampToValueAtTime(1, now + 0.1)
      level.gain.setTargetAtTime(1, now, 0.03)
      this.#drop(before)
    }
    source.start(now, before ? loop.start / 2 : 0)
    this.#voice = { note, source, level }
  }

  #drop({ source, level }: Bowed) {
    const now = this.#context.currentTime
    level.gain.setTargetAtTime(0, now, 0.045)
    source.stop(now + 0.35)
    source.onended = () => {
      this.#vibrato.disconnect(source.playbackRate)
      level.disconnect()
    }
  }

  play({ right }: Partial<Record<Side, Move>>, stroke: number, dt: number) {
    const now = this.#context.currentTime
    const goal = right ? clamp((stroke - 0.1) / 0.8, 0, 1) ** 0.6 : 0
    // Vĩ đổi chiều thì khựng một thoáng, tiếng chỉ hẹp lại chứ không đứt
    this.#level += (goal - this.#level) * (1 - Math.exp(-dt / (goal > this.#level ? 0.06 : 0.26)))

    // Tiếng kéo dài thì sóng lan đều đều, kéo mạnh thì dồn hơn
    this.#wave += dt * this.#level
    if (this.#wave > 0.28) {
      this.#wave = 0
      this.#onNote(this.#level)
    }

    // Kéo khoan thai thì nhạc chậm lại một chút, nhưng vẫn ra câu nhạc
    if (this.#level > 0.2) this.#held += dt * (0.75 + 0.3 * this.#level)
    let [note, length] = TUNE[this.#step]
    if (this.#held > length) {
      this.#next()
      ;[note, length] = TUNE[this.#step]
    }
    if (this.#level > 0.05 && this.#voice?.note !== note) this.#sound(note)
    else if (this.#level < 0.01 && this.#voice) {
      this.#drop(this.#voice)
      this.#voice = null
      // Nốt bỏ dở đã nghe được quá nửa thì lần sau vào nốt kế
      if (this.#held > length / 2) this.#next()
      this.#held = 0
    }

    // Nốt giữ lâu mới rung, sâu khoảng một phần tư nửa cung
    this.#vibrato.gain.setTargetAtTime(clamp((this.#held - 0.22) * 0.028, 0, 0.014), now, 0.05)
    this.#tone.frequency.setTargetAtTime(2200 + this.#level * 7000, now, 0.03)
    // Mỗi nốt nở ra rồi lắng xuống
    const swell = 0.72 + 0.28 * Math.sin(Math.PI * Math.min(this.#held / length, 1))
    this.#bow.gain.cancelScheduledValues(now)
    this.#bow.gain.setTargetAtTime(this.#level * swell, now, 0.03)
    // Trang ngừng vẽ (đổi thẻ, máy treo) thì tiếng tự tắt chứ không kéo dài mãi
    this.#bow.gain.setTargetAtTime(0, now + 0.25, 0.06)
  }

  #next() {
    this.#held = 0
    this.#step = (this.#step + 1) % TUNE.length
    // Hết câu thì nhấc vĩ, vào lại từ đầu
    if (this.#step === 0 && this.#voice) {
      this.#drop(this.#voice)
      this.#voice = null
    }
  }

  rest() {
    this.#level = 0
    this.#step = 0
    this.#held = 0
    if (this.#voice) this.#drop(this.#voice)
    this.#voice = null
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
    this.#room = new ConvolverNode(context, { buffer: this.#echo(1.4) })
    this.#room.connect(new GainNode(context, { gain: 0.3 })).connect(this.#volume)

    // Tiếng nhị ngân trong khán phòng rộng hơn
    const stage = new GainNode(context, { gain: 0.65 })
    const hall = new ConvolverNode(context, { buffer: this.#echo(2.2) })
    stage.connect(this.#volume)
    stage.connect(hall).connect(new GainNode(context, { gain: 0.33 })).connect(this.#volume)
    this.#instruments = {
      zither: new Zither((note, volume, pan) => {
        this.#pluck(note, volume, pan)
        onNote(pan < 0 ? 'left' : 'right', volume)
      }),
      drum: new Drum((side, volume) => {
        this.#hit(side, volume)
        onNote(side, volume)
      }),
      fiddle: new Fiddle(context, stage, (note) => this.#samples.get(`erhu-${note}`), (volume) => onNote('right', volume)),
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

  #echo(seconds: number) {
    const { sampleRate } = this.#context
    const buffer = this.#context.createBuffer(2, sampleRate * seconds, sampleRate)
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
