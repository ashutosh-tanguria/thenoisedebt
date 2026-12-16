import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const game = fileURLToPath(new URL('apps/game/', root))
const vite = fileURLToPath(new URL('node_modules/vite/bin/vite.js', root))
const run = (args, cwd) => spawn(process.execPath, args, { cwd, stdio: 'inherit' })
const children = [
  run(['--import', 'tsx', 'apps/server/src/index.ts'], fileURLToPath(root)),
  run([vite], game),
]

function stop(code) {
  if (process.exitCode === undefined) process.exitCode = code
  for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM')
}

for (const child of children) {
  child.once('error', error => { console.error(error.message); stop(1) })
  child.once('exit', (code, signal) => stop(code ?? (signal === 'SIGTERM' || signal === 'SIGINT' ? 0 : 1)))
}
process.once('SIGINT', () => stop(0))
process.once('SIGTERM', () => stop(0))
