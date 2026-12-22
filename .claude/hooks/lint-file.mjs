// PostToolUse (Edit|Write): lint ngay file .ts/.tsx vừa sửa. Exit 2 = báo lỗi lại cho Claude.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const file = JSON.parse(readFileSync(0, 'utf8')).tool_input?.file_path
if (!file || !/\.tsx?$/.test(file)) process.exit(0)

const relative = path.relative(path.join(root, 'src'), path.resolve(root, file))
if (relative.startsWith('..') || path.isAbsolute(relative)) process.exit(0)

const oxlint = path.join(root, 'node_modules/oxlint/bin/oxlint')
if (!existsSync(oxlint)) process.exit(0)

const run = spawnSync(process.execPath, [oxlint, path.resolve(root, file)], { cwd: root, encoding: 'utf8' })
if (run.status !== 0) {
  console.error(`oxlint báo lỗi:\n${run.stdout}${run.stderr}`)
  process.exit(2)
}
