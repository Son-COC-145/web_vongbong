// Chụp một trang ở nhiều cỡ màn hình, bắt lỗi giao diện thường gặp, và so với ảnh thiết kế nếu có.
// Dùng: node visual-check.mjs [/duong-dan] [--sizes 1917x912,390x844] [--design .visual/pdf/trang-2.png] [--section #gioi-thieu] [--min-font 16] [--url http://localhost:5173]
// --section: chỉ so thiết kế với một phần của trang, vì trang chủ ghép từ nhiều bản thiết kế.
// --min-font: giả lập trình duyệt ép cỡ chữ tối thiểu, như máy của khách.
// Ảnh nằm trong .visual/. Thoát với mã 1 nếu phát hiện lỗi.
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import puppeteer from 'puppeteer-core'
import sharp from 'sharp'

const DEFAULT_SIZES = '1920x1080,1917x912,1366x650,1280x600,1100x800,1024x768,820x1180,390x844,360x640'
// Khung vẽ của web.pdf rộng 1920, so ở đúng cỡ này thì không phải co giãn ảnh nào.
const DESIGN_WIDTH = 1920
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { sizes: { type: 'string' }, design: { type: 'string' }, section: { type: 'string' }, 'min-font': { type: 'string' }, url: { type: 'string' } },
})
// Git Bash trên Windows đổi "/gioi-thieu" thành "C:/Program Files/Git/gioi-thieu", nên chỉ lấy phần cuối.
const route = `/${(positionals[0] ?? '/').replace(/^[A-Za-z]:\/.*?\/Git(\/|$)/, '').replace(/^\/+/, '')}`
const out = path.join('.visual', 'check', route.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home')
mkdirSync(out, { recursive: true })

const isProjectServer = (url) =>
  fetch(url, { signal: AbortSignal.timeout(2000) })
    .then(async (response) => (await response.text()).includes('VỌNG BÓNG'))
    .catch(() => false)

// Ưu tiên server đang chạy: Vite chỉ cho mỗi dự án một dev server.
let server
let base = values.url ?? 'http://localhost:5173'
if (!(await isProjectServer(base))) {
  if (values.url) throw new Error(`Không thấy trang của dự án tại ${values.url}`)
  const { createServer } = await import('vite')
  server = await createServer({ server: { port: 5190 }, logLevel: 'error' })
  await server.listen()
  base = server.resolvedUrls.local[0]
}

async function launch() {
  // Chỉ mở localhost nên bỏ bước tự dò proxy: có mạng làm lần mở trang đầu kẹt hơn 20 giây.
  const args = ['--no-proxy-server']
  if (values['min-font']) args.push(`--blink-settings=minimumFontSize=${values['min-font']}`)
  const options = { headless: true, args, ignoreDefaultArgs: ['--hide-scrollbars'] }
  if (process.env.CHROME_PATH) return puppeteer.launch({ ...options, executablePath: process.env.CHROME_PATH })
  try {
    return await puppeteer.launch({ ...options, channel: 'chrome' })
  } catch (error) {
    const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
    if (existsSync(edge)) return puppeteer.launch({ ...options, executablePath: edge })
    throw error
  }
}

const problems = []
let browser
try {
  browser = await launch()
  const page = await browser.newPage()
  // Bỏ qua hiệu ứng mở trang chủ, chụp thẳng bố cục cuối.
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  page.setDefaultTimeout(15000)
  let label = ''
  page.on('console', (message) => {
    if (['error', 'warn'].includes(message.type())) problems.push(`${label}: console: ${message.text()}`)
  })
  page.on('pageerror', (error) => problems.push(`${label}: lỗi JS: ${error}`))

  const open = async (width, height) => {
    label = `${width}x${height}`
    await page.setViewport({ width, height })
    await page.goto(new URL(route, base).href, { waitUntil: 'load' })
    await page.waitForSelector('h1')
    await page.evaluate(async () => {
      await document.fonts.ready
      // Ảnh lazy chưa vào khung nhìn sẽ không bao giờ tải xong, nên ép tải ngay.
      for (const image of document.images) image.loading = 'eager'
      await Promise.all([...document.images].map((image) => image.decode().catch(() => {})))
    })
  }

  for (const size of (values.sizes ?? DEFAULT_SIZES).split(',')) {
    const [width, height] = size.split('x').map(Number)
    await open(width, height)
    const found = await page.evaluate(() => {
      const list = []
      const root = document.documentElement
      if (root.scrollWidth > root.clientWidth) list.push(`tràn ngang ${root.scrollWidth - root.clientWidth}px`)
      for (const image of document.images) {
        const name = image.alt || image.currentSrc.split('/').pop()
        if (!image.naturalWidth) {
          list.push(`ảnh không tải được: ${name}`)
          continue
        }
        const { width, height } = image.getBoundingClientRect()
        if (!width || !height || getComputedStyle(image).objectFit !== 'fill') continue
        const stretch = width / height / (image.naturalWidth / image.naturalHeight)
        if (Math.abs(stretch - 1) > 0.03) list.push(`ảnh bị méo ${Math.round((stretch - 1) * 100)}%: ${name}`)
      }
      // Khách yêu cầu mỗi section vừa khít một màn hình trên desktop.
      if (matchMedia('(min-width: 1100px) and (min-aspect-ratio: 5/4)').matches) {
        for (const section of document.querySelectorAll('main > section')) {
          const { height } = section.getBoundingClientRect()
          if (Math.abs(height - innerHeight) > 1) list.push(`section "${section.id || section.className}" cao ${Math.round(height)}px, màn hình ${innerHeight}px`)
        }
      }
      for (const element of document.querySelectorAll('p, a, li, button, h1, h2, h3, h4')) {
        if (!element.innerText?.trim() || !element.getClientRects().length) continue
        const text = element.textContent.trim().slice(0, 30)
        // Đo phần chữ thật, vì overflow: hidden khiến chữ bị cắt mà trang không tràn.
        const range = document.createRange()
        range.selectNodeContents(element)
        const box = range.getBoundingClientRect()
        if (box.left < -1 || box.right > root.clientWidth + 1) list.push(`nội dung bị cắt ở mép màn hình: "${text}"`)
        // Section cao đúng một màn hình cũng cắt chữ ở mép trên và dưới.
        const section = element.closest('section, footer')?.getBoundingClientRect()
        if (section && (box.top < section.top - 1 || box.bottom > section.bottom + 1)) list.push(`nội dung bị cắt ở mép trên/dưới của section: "${text}"`)
        const fontSize = parseFloat(getComputedStyle(element).fontSize)
        if (fontSize < 13) list.push(`chữ quá nhỏ ${fontSize.toFixed(1)}px: "${text}"`)
      }
      // Hai khối chữ đè lên nhau: hay gặp khi trình duyệt ép chữ to hơn dự tính.
      const blocks = [...document.querySelectorAll('main p, main h2, main h3, main h4, footer p, footer li, footer h3, header a')]
        .filter((element) => element.innerText?.trim() && element.getClientRects().length)
        .map((element) => {
          const range = document.createRange()
          range.selectNodeContents(element)
          return { element, box: range.getBoundingClientRect(), text: element.textContent.trim().slice(0, 24) }
        })
      blocks.forEach((a, index) => {
        for (const b of blocks.slice(index + 1)) {
          if (a.element.contains(b.element) || b.element.contains(a.element)) continue
          const x = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left)
          const y = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top)
          // Khung dòng chữ cao hơn nét chữ, nên chồng vài px vẫn chưa đè nhau.
          if (x > 2 && y > 7) list.push(`chữ đè nhau ${Math.round(y)}px: "${a.text}" và "${b.text}"`)
        }
      })
      // Ảnh che chữ: tại các điểm nằm trên chữ, lớp phía trên có phải phần đục của một ảnh không.
      const context = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true })
      const isOpaqueAt = (image, x, y) => {
        const { left, top, width, height } = image.getBoundingClientRect()
        context.clearRect(0, 0, 1, 1)
        context.drawImage(image, ((x - left) / width) * image.naturalWidth, ((y - top) / height) * image.naturalHeight, 1, 1, 0, 0, 1, 1)
        return context.getImageData(0, 0, 1, 1).data[3] > 200
      }
      for (const { element, text } of blocks) {
        element.scrollIntoView({ block: 'center', behavior: 'instant' })
        const range = document.createRange()
        range.selectNodeContents(element)
        const points = [...range.getClientRects()].flatMap((line) => [0.03, 0.25, 0.5, 0.75, 0.97].map((part) => [line.left + part * line.width, line.top + line.height / 2]))
        const cover = points.flatMap(([x, y]) => {
          const stack = document.elementsFromPoint(x, y)
          const own = stack.findIndex((node) => element.contains(node) || node.contains(element))
          return stack.slice(0, Math.max(own, 0)).filter((node) => node.tagName === 'IMG' && isOpaqueAt(node, x, y))
        })[0]
        if (cover) list.push(`ảnh "${cover.alt}" che chữ: "${text}"`)
      }
      scrollTo({ top: 0, behavior: 'instant' })
      return list
    })
    problems.push(...found.map((text) => `${size}: ${text}`))
    const file = path.join(out, `${size}.png`)
    // Chụp cả trang làm thanh cuộn biến mất và cắt mất mép phải, nên ẩn trước khi chụp.
    await page.addStyleTag({ content: 'html { scrollbar-width: none }' })
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    await page.screenshot({ path: file, fullPage: true })
    console.log(`${file}${found.length ? '  ← có lỗi' : ''}`)
  }

  if (values.design) {
    const meta = await sharp(values.design).metadata()
    const [width, height] = [DESIGN_WIDTH, Math.round((meta.height * DESIGN_WIDTH) / meta.width)]
    // Section luôn cao bằng màn hình 16:9, kể cả khi thiết kế của chân trang thấp hơn.
    await open(width, (DESIGN_WIDTH * 9) / 16)
    await page.addStyleTag({ content: 'html { scrollbar-width: none }' })
    const target = values.section ? await page.$(values.section) : page
    if (!target) throw new Error(`Không tìm thấy phần ${values.section}`)
    const shot = await target.screenshot()
    const pixels = (input) => sharp(input).flatten({ background: '#fff' }).resize(width, height, { fit: 'fill' }).toColourspace('srgb').png().toBuffer()
    const [design, web] = await Promise.all([pixels(values.design), pixels(shot)])
    const { data: diff, info } = await sharp(design).composite([{ input: web, blend: 'difference' }]).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    let changed = 0
    for (let i = 0; i < diff.length; i += info.channels) {
      if (Math.max(diff[i], diff[i + 1], diff[i + 2]) > 60) changed++
    }
    const file = path.join(out, `so-sanh${(values.section ?? '').replace(/\W+/g, '-')}.png`)
    await sharp({ create: { width, height: height * 3 + 20, channels: 3, background: '#444' } })
      .composite([
        { input: design, left: 0, top: 0 },
        { input: web, left: 0, top: height + 10 },
        { input: diff, raw: { width: info.width, height: info.height, channels: info.channels }, left: 0, top: height * 2 + 20 },
      ])
      .png()
      .toFile(file)
    console.log(`${file}  (trên: thiết kế, giữa: web, dưới: khác biệt; ${((changed / (width * height)) * 100).toFixed(1)}% điểm ảnh lệch rõ)`)
  }
} finally {
  await browser?.close()
  await server?.close()
}

if (problems.length) {
  console.error(`\nPhát hiện ${problems.length} vấn đề:\n- ${[...new Set(problems)].join('\n- ')}`)
  process.exitCode = 1
} else {
  console.log('\nKhông phát hiện lỗi tự động. Vẫn cần mở ảnh ra xem bằng mắt.')
}
