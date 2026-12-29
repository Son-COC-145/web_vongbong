import type { Point } from './handWorker'
import type { Side } from './hands'
import type { Armhole, Matrix } from './rig'

/** Khoảng cách mắt lưới, đơn vị rối. Nhỏ hơn nữa mắt không thấy khác. */
const CELL = 12

const VERTEX = `
attribute vec2 place;
attribute vec2 spot;
uniform vec2 corner;
uniform vec2 size;
varying vec2 at;
void main() {
  at = spot;
  vec2 on = (place - corner) / size * 2.0 - 1.0;
  gl_Position = vec4(on.x, -on.y, 0.0, 1.0);
}`
const FRAGMENT = `
precision mediump float;
uniform sampler2D cloth;
varying vec2 at;
void main() { gl_FragColor = texture2D(cloth, at); }`

/** Tấm vải tay áo chia thành lưới. Mép ở nách áo đứng yên theo thân, càng ra xa càng xoay theo cánh tay,
    nên giơ tay lên thì vải ở nách căng ra thành một đường cong liền, không thành hai mảnh ghép. */
export class Sleeve {
  readonly #rest: Float32Array
  readonly #weights: Float32Array
  readonly #pivot: Point
  readonly spots: Float32Array
  readonly corners: Uint16Array
  /** Chỗ các mắt lưới trên canvas, tính lại mỗi khung */
  readonly places: Float32Array

  constructor(box: { x: number; y: number; width: number; height: number }, side: Side, pivot: Point, { top, pit, spread }: Armhole) {
    const [columns, rows] = [Math.ceil(box.width / CELL), Math.ceil(box.height / CELL)]
    const count = (columns + 1) * (rows + 1)
    this.#pivot = pivot
    this.#rest = new Float32Array(count * 2)
    this.#weights = new Float32Array(count)
    this.spots = new Float32Array(count * 2)
    this.places = new Float32Array(count * 2)
    this.corners = new Uint16Array(columns * rows * 6)

    const seam = { x: pit.x - top.x, y: pit.y - top.y }
    const long = seam.x ** 2 + seam.y ** 2
    // Thân nằm bên phải tay trái, bên trái tay phải
    const inward = side === 'left' ? 1 : -1
    for (let i = 0; i < count; i++) {
      const [u, v] = [(i % (columns + 1)) / columns, Math.floor(i / (columns + 1)) / rows]
      const [x, y] = [box.x + u * box.width, box.y + v * box.height]
      this.spots.set([u, v], i * 2)
      this.#rest.set([x, y], i * 2)
      const along = ((x - top.x) * seam.x + (y - top.y) * seam.y) / long
      const share = Math.min(Math.max(along, 0), 1)
      const [dx, dy] = [x - top.x - seam.x * share, y - top.y - seam.y * share]
      const onBody = share === along && dx * inward > 0
      const far = onBody ? 0 : Math.min(1, Math.hypot(dx, dy) / (spread.top + (spread.pit - spread.top) * share))
      this.#weights[i] = far * far * (3 - 2 * far)
    }
    let next = 0
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const a = row * (columns + 1) + column
        const c = a + columns + 1
        this.corners.set([a, a + 1, c, a + 1, c + 1, c], next)
        next += 6
      }
    }
  }

  /** `bend`: cánh tay đã xoay bao nhiêu so với thân. `view`: từ toạ độ thân ra điểm ảnh của canvas. */
  pose(bend: number, [a, b, c, d, e, f]: Matrix) {
    const { x: px, y: py } = this.#pivot
    for (let i = 0; i < this.#weights.length; i++) {
      const angle = this.#weights[i] * bend
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
      const [dx, dy] = [this.#rest[i * 2] - px, this.#rest[i * 2 + 1] - py]
      const [x, y] = [px + cos * dx - sin * dy, py + sin * dx + cos * dy]
      this.places[i * 2] = a * x + c * y + e
      this.places[i * 2 + 1] = b * x + d * y + f
    }
  }
}

/** Vẽ các tấm vải bằng WebGL ở một canvas riêng rồi dán sang canvas chính. Máy không có WebGL thì vẽ từng tam giác, chậm hơn nhưng cùng hình. */
export class ClothPainter {
  readonly #canvas = document.createElement('canvas')
  #gl: WebGL2RenderingContext | null = null
  #corner: WebGLUniformLocation | null = null
  #size: WebGLUniformLocation | null = null
  #textures = new Map<ImageBitmap, WebGLTexture>()

  constructor() {
    // Card đồ hoạ bị lấy mất rồi trả lại (máy ngủ, đổi card): dựng lại từ đầu
    this.#canvas.addEventListener('webglcontextlost', (event) => event.preventDefault())
    this.#canvas.addEventListener('webglcontextrestored', () => this.#start())
    this.#start()
  }

  #start() {
    this.#textures.clear()
    const gl = (this.#gl = this.#canvas.getContext('webgl2', { depth: false, antialias: false }))
    if (!gl) return
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.bindAttribLocation(program, 0, 'place')
    gl.bindAttribLocation(program, 1, 'spot')
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      this.#gl = null
      return
    }
    gl.useProgram(program)
    this.#corner = gl.getUniformLocation(program, 'corner')
    this.#size = gl.getUniformLocation(program, 'size')
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    for (const index of [0, 1]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
      gl.enableVertexAttribArray(index)
      gl.vertexAttribPointer(index, 2, gl.FLOAT, false, 0, 0)
      this.#buffers[index] = gl.getParameter(gl.ARRAY_BUFFER_BINDING)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  }
  readonly #buffers: WebGLBuffer[] = []

  #texture(gl: WebGL2RenderingContext, picture: ImageBitmap) {
    let texture = this.#textures.get(picture)
    gl.bindTexture(gl.TEXTURE_2D, texture ?? null)
    if (texture) return
    texture = gl.createTexture()
    this.#textures.set(picture, texture)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  }

  /** Vẽ lần lượt từng tấm lên `target`, đè lên hình đã có */
  draw(target: CanvasRenderingContext2D, sheets: { sleeve: Sleeve; picture: ImageBitmap }[]) {
    const gl = this.#gl
    target.resetTransform()
    if (!gl || gl.isContextLost()) {
      for (const { sleeve, picture } of sheets) drawTriangles(target, sleeve, picture)
      return
    }
    // Chỉ vẽ và chép vùng có tay áo: chép cả tấm cỡ màn hình thì máy yếu bị chậm
    let [left, top, right, bottom] = [target.canvas.width, target.canvas.height, 0, 0]
    for (const { places } of sheets.map(({ sleeve }) => sleeve)) {
      for (let i = 0; i < places.length; i += 2) {
        left = Math.min(left, places[i])
        right = Math.max(right, places[i])
        top = Math.min(top, places[i + 1])
        bottom = Math.max(bottom, places[i + 1])
      }
    }
    left = Math.max(0, Math.floor(left))
    top = Math.max(0, Math.floor(top))
    const width = Math.min(target.canvas.width, Math.ceil(right)) - left
    const height = Math.min(target.canvas.height, Math.ceil(bottom)) - top
    if (width <= 0 || height <= 0) return
    // Canvas chỉ to ra chứ không thu lại, vì mỗi lần đổi cỡ là phải cấp bộ nhớ mới
    const canvas = this.#canvas
    if (canvas.width < width) canvas.width = Math.ceil(width / 128) * 128
    if (canvas.height < height) canvas.height = Math.ceil(height / 128) * 128
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(this.#corner, left, top)
    gl.uniform2f(this.#size, canvas.width, canvas.height)
    for (const { sleeve, picture } of sheets) {
      this.#texture(gl, picture)
      for (const [index, values] of [sleeve.places, sleeve.spots].entries()) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.#buffers[index])
        gl.bufferData(gl.ARRAY_BUFFER, values, gl.STREAM_DRAW)
      }
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sleeve.corners, gl.STREAM_DRAW)
      gl.drawElements(gl.TRIANGLES, sleeve.corners.length, gl.UNSIGNED_SHORT, 0)
    }
    target.drawImage(canvas, 0, 0, width, height, left, top, width, height)
  }
}

function drawTriangles(target: CanvasRenderingContext2D, { places, spots, corners }: Sleeve, picture: ImageBitmap) {
  for (let i = 0; i < corners.length; i += 3) {
    const [a, b, c] = [corners[i], corners[i + 1], corners[i + 2]].map((k) => ({
      x: places[k * 2],
      y: places[k * 2 + 1],
      u: spots[k * 2] * picture.width,
      v: spots[k * 2 + 1] * picture.height,
    }))
    const area = (b.u - a.u) * (c.v - a.v) - (c.u - a.u) * (b.v - a.v)
    const across = (key: 'x' | 'y') => ((b[key] - a[key]) * (c.v - a.v) - (c[key] - a[key]) * (b.v - a.v)) / area
    const down = (key: 'x' | 'y') => ((c[key] - a[key]) * (b.u - a.u) - (b[key] - a[key]) * (c.u - a.u)) / area
    const [m, n, p, q] = [across('x'), across('y'), down('x'), down('y')]
    // Nới mỗi tam giác nửa điểm ảnh để không lộ kẽ giữa hai tam giác cạnh nhau
    const [mx, my] = [(a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3]
    target.save()
    target.beginPath()
    for (const { x, y } of [a, b, c]) {
      const grow = 1 + 0.7 / Math.max(Math.hypot(x - mx, y - my), 1)
      target.lineTo(mx + (x - mx) * grow, my + (y - my) * grow)
    }
    target.clip()
    target.setTransform(m, n, p, q, a.x - m * a.u - p * a.v, a.y - n * a.u - q * a.v)
    target.drawImage(picture, 0, 0)
    target.restore()
  }
}
