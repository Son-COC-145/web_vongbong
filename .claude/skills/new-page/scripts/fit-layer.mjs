// Tìm vị trí và kích thước của một lớp PNG trong ảnh thiết kế, theo đơn vị --u (thiết kế rộng 1256).
// Dùng: node fit-layer.mjs <ảnh thiết kế> <lớp.png> [--region x,y,w,h]
// --region: phần của lớp (tỉ lệ 0–1) dùng để so khớp, khi phần còn lại bị lớp khác che.
import sharp from 'sharp'

const DESIGN_WIDTH = 1256
const args = process.argv.slice(2)
const flag = args.indexOf('--region')
const region = flag >= 0 ? args.splice(flag, 2)[1].split(',').map(Number) : [0, 0, 1, 1]
const [designFile, layerFile] = args
if (!designFile || !layerFile) throw new Error('Dùng: node fit-layer.mjs <thiết kế> <lớp.png> [--region x,y,w,h]')

const trimmed = await sharp(layerFile)
  .ensureAlpha()
  .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 0 })
  .resize(1400, 1400, { fit: 'inside', withoutEnlargement: true })
  .png({ compressionLevel: 1 })
  .toBuffer({ resolveWithObject: true })
const ratio = trimmed.info.height / trimmed.info.width

const designs = new Map()
async function designAt(scale) {
  if (!designs.has(scale)) {
    const image = sharp(designFile).flatten({ background: '#fff' }).resize(Math.round(DESIGN_WIDTH * scale))
    const { data, info } = await image.toColourspace('srgb').raw().toBuffer({ resolveWithObject: true })
    designs.set(scale, { data, ...info })
  }
  return designs.get(scale)
}

// Lấy mẫu các điểm đục, ưu tiên nơi màu thay đổi mạnh vì mảng phẳng khớp được ở quá nhiều chỗ.
const layers = new Map()
async function samplesAt(width, limit) {
  const key = `${width}:${limit}`
  if (layers.has(key)) return layers.get(key)
  const { data, info } = await sharp(trimmed.data).resize(width).raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  const points = []
  for (let y = Math.max(1, Math.floor(region[1] * h)); y < Math.min(h - 1, (region[1] + region[3]) * h); y++) {
    for (let x = Math.max(1, Math.floor(region[0] * w)); x < Math.min(w - 1, (region[0] + region[2]) * w); x++) {
      const i = (y * w + x) * 4
      if (data[i + 3] < 250) continue
      let edge = 0
      for (const j of [i - 4, i + 4, i - w * 4, i + w * 4]) {
        if (data[j + 3] < 250) continue
        edge += Math.abs(data[i] - data[j]) + Math.abs(data[i + 1] - data[j + 1]) + Math.abs(data[i + 2] - data[j + 2])
      }
      points.push([x, y, data[i], data[i + 1], data[i + 2], edge])
    }
  }
  const evenly = (list, n) => list.filter((_, i) => i % Math.max(1, Math.floor(list.length / n)) === 0).slice(0, n)
  const byEdge = points.toSorted((a, b) => b[5] - a[5]).slice(0, Math.ceil(points.length * 0.3))
  const picked = [...evenly(byEdge, limit / 2), ...evenly(points, limit / 2)]
  layers.set(key, picked)
  return picked
}

const CAP = 90
function score(design, samples, x, y) {
  let total = 0
  let inside = 0
  for (const [sx, sy, r, g, b] of samples) {
    const px = sx + x
    const py = sy + y
    if (px < 0 || py < 0 || px >= design.width || py >= design.height) continue
    const i = (py * design.width + px) * design.channels
    const diff = (Math.abs(design.data[i] - r) + Math.abs(design.data[i + 1] - g) + Math.abs(design.data[i + 2] - b)) / 3
    total += Math.min(diff, CAP)
    inside++
  }
  return inside < samples.length * 0.75 ? Infinity : total / inside
}

// Bước thô: quét toàn bộ ở 1/8 kích thước, giữ các ứng viên tốt nhất.
const coarse = 1 / 8
const small = await designAt(coarse)
let candidates = []
for (let width = 10; width <= small.width * 1.1; width = Math.max(width + 1, Math.round(width * 1.04))) {
  const samples = await samplesAt(width, 160)
  if (samples.length < 20) continue
  const height = Math.round(width * ratio)
  const best = []
  for (let y = -Math.round(height * 0.25); y < small.height - height * 0.5; y++) {
    for (let x = -Math.round(width * 0.25); x < small.width - width * 0.5; x++) {
      const s = score(small, samples, x, y)
      if (s < (best[2]?.s ?? Infinity)) {
        best.push({ s, width: width / coarse, x: x / coarse, y: y / coarse })
        best.sort((a, b) => a.s - b.s)
        best.length = Math.min(best.length, 3)
      }
    }
  }
  candidates.push(...best)
}
candidates = candidates.sort((a, b) => a.s - b.s).slice(0, 24)

// Tinh chỉnh dần tới từng điểm ảnh.
for (const { scale, dw, dp, limit, keep } of [
  { scale: 1 / 4, dw: 3, dp: 3, limit: 300, keep: 6 },
  { scale: 1 / 2, dw: 3, dp: 3, limit: 600, keep: 3 },
  { scale: 1, dw: 3, dp: 3, limit: 2000, keep: 1 },
]) {
  const design = await designAt(scale)
  const next = []
  for (const c of candidates) {
    let best = { s: Infinity }
    const [cw, cx, cy] = [c.width, c.x, c.y].map((v) => Math.round(v * scale))
    for (let w = cw - dw; w <= cw + dw; w++) {
      const samples = await samplesAt(w, limit)
      for (let y = cy - dp; y <= cy + dp; y++) {
        for (let x = cx - dp; x <= cx + dp; x++) {
          const s = score(design, samples, x, y)
          if (s < best.s) best = { s, width: w / scale, x: x / scale, y: y / scale }
        }
      }
    }
    next.push(best)
  }
  candidates = next.sort((a, b) => a.s - b.s).slice(0, keep)
}

const [{ s, width, x, y }] = candidates
const canvas = await designAt(1)
console.log(`Khung thiết kế: 1256×${canvas.height}`)
console.log(`Vị trí: left ${x}, top ${y}, width ${width}, height ${Math.round(width * ratio)} (đơn vị --u)`)
console.log(`Tính từ mép phải ${canvas.width - x - width}, từ mép dưới ${canvas.height - y - Math.round(width * ratio)}`)
console.log(`Sai lệch ${s.toFixed(1)}/${CAP}: ${s < 20 ? 'khớp tốt' : 'KHÔNG chắc chắn, thử --region với phần không bị che rồi kiểm tra bằng mắt'}`)
