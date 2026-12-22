// Liệt kê ảnh trong một thư mục thiết kế và xuất bản xem trước nhỏ, lớp trong suốt đặt trên nền xanh.
// Dùng: node inspect-layers.mjs image/page2
import { mkdirSync, readdirSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const dir = process.argv[2]
if (!dir) throw new Error('Thiếu thư mục. Ví dụ: node inspect-layers.mjs image/page2')
const out = path.join('.visual', path.basename(dir))
mkdirSync(out, { recursive: true })

for (const name of readdirSync(dir).filter((n) => /\.(png|jpe?g|webp)$/i.test(n)).sort()) {
  const file = path.join(dir, name)
  const { width, height, hasAlpha } = await sharp(file).metadata()
  let note = 'không trong suốt'
  if (hasAlpha) {
    const alpha = await sharp(file).extractChannel(3).raw().toBuffer()
    let [left, top, right, bottom, clear] = [width, height, -1, -1, 0]
    for (let y = 0, i = 0; y < height; y++) {
      for (let x = 0; x < width; x++, i++) {
        if (alpha[i] === 0) {
          clear++
          continue
        }
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
    const percent = Math.round((clear / alpha.length) * 100)
    note = `trong suốt ${percent}%, vùng có hình x=${left} y=${top} w=${right - left + 1} h=${bottom - top + 1}`
  }
  const preview = path.join(out, `${path.parse(name).name.replace(/\s+/g, '_').slice(0, 40)}.png`)
  await sharp(file)
    .resize(1100, 1100, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#788cc8' })
    .png()
    .toFile(preview)
  console.log(`${name}\n  ${width}×${height}, ${note}\n  xem trước: ${preview}`)
}
