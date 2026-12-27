// Xuất một ảnh gốc thành WebP nhiều bề rộng, tự cắt viền trong suốt.
// Dùng: node export-webp.mjs "image/page2/web 1.png" src/assets/about/scene 800,1400,2200 [góc xoay]
// Góc xoay theo chiều kim đồng hồ, dùng cho ba vé: file gốc đứng, trên trang nằm ngang (90).
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const [input, target, widthList = '800,1400,2200', angle = '0'] = process.argv.slice(2)
if (!input || !target) throw new Error('Dùng: node export-webp.mjs <ảnh gốc> <đường dẫn đích, không đuôi> [bề rộng,...] [góc xoay]')
mkdirSync(path.dirname(target), { recursive: true })

const { hasAlpha } = await sharp(input).metadata()
let source = sharp(input)
if (hasAlpha) source = source.trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 0 })
if (Number(angle)) source = sharp(await source.png({ compressionLevel: 1 }).toBuffer()).rotate(Number(angle))
const { data, info } = await source.png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true })
console.log(`Vùng ảnh dùng để xuất: ${info.width}×${info.height}`)

for (const width of widthList.split(',').map(Number)) {
  if (width > info.width) {
    console.log(`Bỏ qua ${width}px: ảnh gốc chỉ rộng ${info.width}px`)
    continue
  }
  const file = `${target}-${width}.webp`
  const result = await sharp(data).resize(width).webp({ quality: 82, alphaQuality: 90 }).toFile(file)
  console.log(`${file}  ${result.width}×${result.height}  ${Math.round(result.size / 1024)} kB`)
}
