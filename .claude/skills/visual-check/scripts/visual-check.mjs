// Chụp một trang ở nhiều cỡ màn hình, bắt lỗi giao diện thường gặp, và so với ảnh thiết kế nếu có.
// Dùng: node visual-check.mjs [/duong-dan] [--sizes 1256x706,390x844] [--design image/page2/thiet-ke.jpg] [--section #gioi-thieu] [--url http://localhost:5173]
// --section: chỉ so thiết kế với một phần của trang, vì trang chủ ghép từ nhiều bản thiết kế.
// Ảnh nằm trong .visual/. Thoát với mã 1 nếu phát hiện lỗi.
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import puppeteer from 'puppeteer-core'
import sharp from 'sharp'

const DEFAULT_SIZES = '1917x912,1366x650,1100x800,1024x768,820x1180,390x844'
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { sizes: { type: 'string' }, design: { type: 'string' }, section: { type: 'string' }, url: { type: 'string' } },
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
  const options = { headless: true, ignoreDefaultArgs: ['--hide-scrollbars'] }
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
      for (const element of document.querySelectorAll('p, a, li, button, h1, h2, h3')) {
        if (!element.innerText?.trim() || !element.getClientRects().length) continue
        const text = element.textContent.trim().slice(0, 30)
        // Đo phần chữ thật, vì overflow: hidden khiến chữ bị cắt mà trang không tràn.
        const range = document.createRange()
        range.selectNodeContents(element)
        const box = range.getBoundingClientRect()
        if (box.left < -1 || box.right > root.clientWidth + 1) list.push(`nội dung bị cắt ở mép màn hình: "${text}"`)
        // Section cao đúng một màn hình cũng cắt chữ ở mép trên và dưới.
        const section = element.closest('section')?.getBoundingClientRect()
        if (section && (box.top < section.top - 1 || box.bottom > section.bottom + 1)) list.push(`nội dung bị cắt ở mép trên/dưới của section: "${text}"`)
        const fontSize = parseFloat(getComputedStyle(element).fontSize)
        if (fontSize < 13) list.push(`chữ quá nhỏ ${fontSize.toFixed(1)}px: "${text}"`)
      }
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
    const [width, height] = [1256, Math.round((meta.height * 1256) / meta.width)]
    await open(width, height)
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
