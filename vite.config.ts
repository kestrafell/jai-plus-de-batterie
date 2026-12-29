/// <reference types="node" />
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** Ships the licences, then writes sw.js with the exact list of what was built. */
function offline(): Plugin {
  let root = ''
  let out = ''
  const read = (path: string) => readFileSync(join(root, path), 'utf8').trim()
  return {
    name: 'jai-plus-de-batterie-offline',
    apply: 'build',
    configResolved(config) {
      root = config.root
      out = resolve(root, config.build.outDir)
    },
    writeBundle() {
      const licences: [string, string][] = [
        ['J\'ai plus de batterie', 'COPYRIGHT.txt'],
        ['La licence du jeu, GPL version 3', 'LICENSE.txt'],
        ['inkjs, inclus dans ce jeu', 'node_modules/inkjs/LICENSE.md'],
        ['Patrick Hand, la police de ce jeu', 'node_modules/@fontsource/patrick-hand/LICENSE'],
      ]
      // The mark at the start makes a browser read UTF-8, even when the host does not say so.
      writeFileSync(join(out, 'licences.txt'), '\ufeff' +
        licences.map(([title, path]) => `===== ${title} =====\n\n${read(path)}\n`).join('\n'))

      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name))
        // The preview of a shared link: the game never shows it.
        .filter((path) => path !== join(out, 'sw.js') && path !== join(out, 'apercu.jpg'))
        .sort()
        .map((path) => {
          const url = relative(out, path).split(sep).join('/')
          const fingerprint = createHash('sha256').update(readFileSync(path)).digest('base64')
          // Some hosts redirect index.html to its folder, which a worker may not serve.
          return [url === 'index.html' ? './' : url, `sha256-${fingerprint}`]
        })
      const list = JSON.stringify(files)
      const version = createHash('sha256').update(list).digest('hex').slice(0, 12)
      writeFileSync(join(out, 'sw.js'),
        read('src/sw.js').replace('\'%FILES%\'', () => list).replace('%VERSION%', version) + '\n')
    },
  }
}

export default defineConfig({
  // Relative links, so that dist/ works from any folder.
  base: './',
  // The oldest Safari with container queries, which the style sheet needs.
  build: { target: 'safari16.0' },
  plugins: [offline()],
  // The simulated games take a few seconds, more on a busy machine.
  // One file per core: they only compute, and the longest ones are split for that.
  test: { include: ['tests/**/*.test.ts'], testTimeout: 30_000, maxWorkers: '100%' },
})
