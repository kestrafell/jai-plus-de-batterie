// Serves dist/ on a free local port and runs every tests/e2e/*.cjs file against it.
// « npm run e2e access » runs only the files whose name contains « access ».
import { spawn } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'

const TIMEOUT_MS = 50_000

const root = fileURLToPath(new URL('..', import.meta.url))
const folder = `${root}tests/e2e/`
const files = readdirSync(folder).filter((name) => name.endsWith('.cjs') && name.includes(process.argv[2] ?? '')).sort()

const server = await preview({ root, logLevel: 'warn', preview: { host: '127.0.0.1', port: 0, open: false } })
const { port } = server.httpServer.address()

const deadline = AbortSignal.timeout(TIMEOUT_MS)
const run = (file) => new Promise((resolve) => {
  const child = spawn(process.execPath, [folder + file], {
    stdio: 'inherit',
    env: { ...process.env, BASE_URL: `http://127.0.0.1:${port}/` },
    signal: deadline,
  })
  child.on('error', (error) => {
    console.error(`${file}: ${error.name === 'AbortError' ? `stopped after ${TIMEOUT_MS / 1000} s` : error.message}`)
    resolve(false)
  })
  child.on('exit', (code) => resolve(code === 0))
})

let passed = files.length > 0
for (const file of files) passed = (await run(file)) && passed
await server.close()
process.exit(passed ? 0 : 1)
