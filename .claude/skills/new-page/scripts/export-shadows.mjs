// Tạo hình bóng cho rạp rối bóng ở phần Trailer: giữ dáng của hình màu, bỏ lớp bóng lệch mờ phía sau.
import sharp from 'sharp'

// [ảnh nguồn, tên, độ đục tối thiểu, các vùng xoá]. Bóng Thiêng xoá hai vòng tròn nền và tai ngựa vàng bị lặp.
const FIGURES = [
  ['home/intro/fan-large', 'nghe', 130, []],
  ['about/figure-sac-800', 'sac', 184, []],
  [
    'about/figure-thieng-800',
    'thieng',
    184,
    [
      '0,330 260,330 260,396 159,396 155,457 128,470 128,612 90,612 45,640 0,640',
      '192,390 219,390 219,420 207,462 185,452',
      '600,590 800,590 800,830 650,830 643,795 612,742 570,620',
    ],
  ],
]

for (const [source, name, solid, erase] of FIGURES) {
  const image = sharp(`src/assets/${source}.webp`)
  const { width, height } = await image.metadata()
  const holes = erase.map((points) => `<polygon points="${points}"/>`).join('')
  const { data, info } = await image
    .ensureAlpha()
    .composite([
      {
        input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${holes}</svg>`),
        blend: 'dest-out',
      },
    ])
    .raw()
    .toBuffer({ resolveWithObject: true })
  // Chỉ phần đặc mới là thân hình; phần mờ hơn là bóng lệch của thiết kế
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = 17
    data[i + 3] = Math.max(0, Math.min(255, (data[i + 3] - solid) * 5))
  }
  const out = await sharp(data, { raw: info })
    .webp({ quality: 80, alphaQuality: 90 })
    .toFile(`src/assets/trailer/shadow-${name}.webp`)
  console.log(name, out.width, out.height, out.size)
}
