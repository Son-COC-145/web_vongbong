// Stop: chạy typecheck + lint trước khi Claude kết thúc lượt, chỉ khi mã nguồn đã đổi từ lần đạt gần nhất.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
// Đã chặn một lần trong lượt này rồi thì cho dừng, tránh lặp vô hạn.
if (JSON.parse(readFileSync(0, 'utf8') || '{}').stop_hook_active) process.exit(0)
if (!existsSync(path.join(root, 'node_modules/typescript'))) process.exit(0)

const sources = readdirSync(path.join(root, 'src'), { recursive: true })
  .filter((name) => /\.(tsx?|css)$/.test(name))
  .map((name) => path.join('src', name))
const configs = ['package.json', 'vite.config.ts', 'tsconfig.app.json', 'tsconfig.node.json', '.oxlintrc.json']
// So cả danh sách file lẫn thời điểm sửa để bắt được trường hợp xoá/đổi tên file.
const state = [...sources, ...configs]
  .filter((name) => existsSync(path.join(root, name)))
  .map((name) => `${name}:${statSync(path.join(root, name)).mtimeMs}`)
  .sort()
  .join('\n')

const stamp = path.join(root, 'node_modules/.cache/claude-check')
if (existsSync(stamp) && readFileSync(stamp, 'utf8') === state) process.exit(0)

const failures = [
  ['tsc -b', ['node_modules/typescript/bin/tsc', '-b']],
  ['oxlint', ['node_modules/oxlint/bin/oxlint', '--deny-warnings']],
].flatMap(([name, args]) => {
  const run = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' })
  return run.status === 0 ? [] : [`--- ${name} ---\n${run.stdout}${run.stderr}`]
})

if (failures.length > 0) {
  console.error(`Chưa thể kết thúc, cần sửa các lỗi sau:\n${failures.join('\n')}`)
  process.exit(2)
}
mkdirSync(path.dirname(stamp), { recursive: true })
writeFileSync(stamp, state)
