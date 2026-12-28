import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { brotliDecompressSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import type { Ending, Truth } from '../src/game/rules'
import { campusMap, endPanel, liarPanel, portrait, streetScene } from '../src/ui/art'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (path: string) => readFileSync(root + path, 'utf8')
const UI = readdirSync(`${root}src/ui`).map((name) => `src/ui/${name}`)

const FONT = 'node_modules/@fontsource/patrick-hand/'

/** The characters a woff2 file can draw, from its cmap table. */
function charactersOf(font: Buffer): Set<number> {
  let at = 48
  const number = () => {
    let value = 0
    for (;;) {
      const byte = font[at++]
      value = value * 128 + (byte & 127)
      if (byte < 128) return value
    }
  }
  let start = 0
  let cmapStart = -1
  for (let i = 0; i < font.readUInt16BE(12); i++) {
    const flags = font[at++]
    const tag = flags & 63
    if (tag === 63) at += 4
    const length = number()
    // glyf and loca are transformed unless their version is 3, the others when it is not 0.
    const transformed = tag === 10 || tag === 11 ? flags >> 6 !== 3 : flags >> 6 !== 0
    if (tag === 0) cmapStart = start
    start += transformed ? number() : length
  }
  const cmap = brotliDecompressSync(font.subarray(at, at + font.readUInt32BE(20))).subarray(cmapStart)

  const found = new Set<number>()
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const table = cmap.subarray(cmap.readUInt32BE(8 + 8 * i))
    if (table.readUInt16BE(0) !== 4) continue
    const segments = table.readUInt16BE(6) / 2
    const field = (row: number, segment: number) => 14 + 2 * (row * segments + segment) + (row > 0 ? 2 : 0)
    for (let s = 0; s < segments; s++) {
      const [last, first, delta, offset] = [0, 1, 2, 3].map((row) => table.readUInt16BE(field(row, s)))
      for (let code = first; code <= last && code < 0xffff; code++) {
        const glyph = offset === 0 ? code + delta : table.readUInt16BE(field(3, s) + offset + 2 * (code - first))
        if (glyph % 65536 !== 0) found.add(code)
      }
    }
  }
  return found
}

/** What the style sheet lets the browser take from the font. */
function servedBy(css: string): (code: number) => boolean {
  const ranges = [...css.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)]
    .map(([, first, last]) => [parseInt(first, 16), parseInt(last ?? first, 16)])
  return (code) => ranges.some(([first, last]) => code >= first && code <= last)
}

describe('the font', () => {
  it('has every character of the story and of the interface', () => {
    const drawn = charactersOf(readFileSync(`${root}${FONT}files/patrick-hand-latin-400-normal.woff2`))
    const served = servedBy(read(`${FONT}latin.css`))
    // Whole files, comments included: more than what is shown, never less.
    const written = ['story/nuit.ink', 'src/main.ts', 'index.html', ...UI].map(read).join('') + '«»éèêàçïœŒ€’\u00a0'
    const missing = [...new Set(written)].filter((character) => {
      const code = character.codePointAt(0)!
      return character !== '\n' && !(drawn.has(code) && served(code))
    })
    expect(missing).toEqual([])
    expect(drawn.has('Ж'.codePointAt(0)!)).toBe(false)
  })
})

describe('the drawings', () => {
  const features = (markup: string) => /<g class="features".*?<\/g>/.exec(markup)?.[0]
  const box = (markup: string) => /viewBox="[^"]+"/.exec(markup)?.[0]

  it('gives Léo and Inès the same eyes, the same mouth and the same size', () => {
    expect(features(portrait('leo'))).toMatch(/<path/)
    expect(features(portrait('leo'))).toBe(features(portrait('ines')))
    expect(box(portrait('leo'))).toBe(box(portrait('ines')))
    expect(portrait('leo')).not.toBe(portrait('ines'))
  })

  it('has one panel per ending, and per truth where the text differs', () => {
    const both = (ending: Ending) => (['A', 'B'] as Truth[]).map((truth) => endPanel(ending, truth))
    const panels = [...both('rentre'), ...both('eteint'), ...both('arnaque'), ...both('vu')]
    expect(new Set(panels).size).toBe(7)
    expect(endPanel('vu', 'A')).toBe(endPanel('vu', 'B'))
    expect(liarPanel('A')).not.toBe(liarPanel('B'))
  })

  it('is made of plain lines and flat colours, hidden from screen readers', () => {
    const endings: Ending[] = ['rentre', 'eteint', 'arnaque', 'vu']
    const all = [
      portrait('leo'), portrait('ines'), streetScene(), campusMap(true), campusMap(false), liarPanel('A'), liarPanel('B'),
      ...endings.flatMap((ending) => [endPanel(ending, 'A'), endPanel(ending, 'B')]),
    ].join('')
    expect(all).not.toMatch(/undefined|NaN|gradient|filter|<image|https?:/i)
    // Signs are drawings inside a drawing, which hides them too.
    expect(all.match(/<svg(?! class="sign")/g)).toHaveLength(all.match(/<svg[^>]* aria-hidden="true"/g)!.length)
  })
})

it('nothing is left of the dot matrix', () => {
  expect(existsSync(`${root}src/ui/dots.ts`)).toBe(false)
  for (const path of ['src/main.ts', 'index.html', ...UI]) expect(read(path), path).not.toMatch(/dotMatrix|dot.matrix|\bdots\b/i)
})
