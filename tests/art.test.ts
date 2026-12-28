import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { brotliDecompressSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { EPISODES } from '../src/episodes'
import { bus } from '../src/episodes/bus'
import { campusMap, endPanel, liarPanel, portrait, streetScene, type Plan } from '../src/episodes/bus/art'
import { readPlan } from '../src/episodes/bus/map'
import type { Ending, Night } from '../src/episodes/types'
import { Story } from '../src/story/story'
import { soundsOf } from '../src/ui/sound'

const root = fileURLToPath(new URL('..', import.meta.url))
const read = (path: string) => readFileSync(root + path, 'utf8')
/** Everything that may write on the screen, or did once. */
const UI = ['ui', 'episodes', 'game', 'story'].flatMap((folder) => readdirSync(`${root}src/${folder}`, { recursive: true })
  .map((name) => `src/${folder}/${name}`)).filter((path) => /\.(ts|css)$/.test(path))
const STORIES = readdirSync(`${root}story`).filter((name) => name.endsWith('.ink')).map((name) => `story/${name}`)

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
    const written = [...STORIES, 'src/main.ts', 'index.html', ...UI].map(read).join('') + '«»éèêàçïœŒ€’\u00a0'
    const missing = [...new Set(written)].filter((character) => {
      const code = character.codePointAt(0)!
      return character !== '\n' && !(drawn.has(code) && served(code))
    })
    expect(STORIES).toContain('story/bus.ink')
    expect(missing).toEqual([])
    expect(drawn.has('Ж'.codePointAt(0)!)).toBe(false)
  })
})

const PLANS: Plan[] = ([1, 2] as const).flatMap((closedLevel) =>
  ([{ at: 'parking', time: '23:46' }, { at: 'salle', time: '23:02' }] as const).flatMap((leo) =>
    (['port', 'lilas'] as const).flatMap((street) =>
      ([null, street === 'port' ? 'lilas' : 'port'] as const).map((movedTo) => ({ closedLevel, leo, stop: { street, movedTo } })))))

describe('the map', () => {
  const factsOf = (night: Night) =>
    new Story(bus, night).play('check_carte').flatMap(({ fact, text }) => (fact ? [{ id: fact, source: 'carte' as const, text }] : []))

  it('draws what the facts say, on every night that changes them', () => {
    const seen = new Map<string, number>()
    for (const night of bus.allNights()) {
      // L2, L3, I1 and I2 change nothing on the map.
      const { versions: v } = night
      if (v.L2 + v.L3 + v.I1 + v.I2 !== 4) continue
      const facts = factsOf(night)
      const says = (words: string) => facts.some(({ text }) => text.includes(words))
      const plan = readPlan(facts)
      expect(plan.closedLevel).toBe(says('Le plus profond est fermé') ? 2 : 1)
      expect(plan.leo).toEqual(says('sur la salle des fêtes. Position relevée à 23:02')
        ? { at: 'salle', time: '23:02' } : { at: 'parking', time: '23:46' })
      expect(plan.stop.street).toBe(says('Arrêt Observatoire : rue du Port') ? 'port' : 'lilas')
      expect(plan.stop.movedTo).toBe(says('déplacé rue du Port') ? 'port' : says('déplacé rue des Lilas') ? 'lilas' : null)
      const drawn = campusMap(plan)
      seen.set(drawn, (seen.get(drawn) ?? 0) + 1)
    }
    expect(seen.size).toBe(PLANS.length)
  })

  it('writes the streets, the places and the note', () => {
    for (const plan of PLANS) {
      const words = [...campusMap(plan).matchAll(/<text[^>]*>([^<]*)</g)].map(([, text]) => text)
      expect(words).toEqual(expect.arrayContaining(['Rue du Port', 'Rue des Lilas', 'Parking', 'Bibliothèque', 'Salle des fêtes', 'Toi', 'fermé', plan.leo.time]))
      // The phrase to check gives a number: the drawing leaves the counting to the player.
      expect(words.join(' ')).not.toMatch(/-\d|niveau/)
      expect(words.includes('Déplacé')).toBe(plan.stop.movedTo !== null)
    }
  })
})

describe('the voice message', () => {
  it('has a caption of its own for each version, and sounds in the same order', () => {
    const captions = [...read('story/bus.ink').matchAll(/#fact:son #caption:(.*)$/gm)].map(([, caption]) => caption)
    expect(captions).toHaveLength(4)
    expect(new Set(captions).size).toBe(4)
    const sounds = captions.map((caption) => soundsOf(caption))
    for (const [i, sequence] of sounds.entries()) {
      expect(sequence.length, captions[i]).toBeGreaterThanOrEqual(2)
      for (const other of sounds.slice(i + 1)) expect(sequence).not.toEqual(other)
    }
    expect(soundsOf('[tissu qui frotte]')).toHaveLength(1)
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
    const both = (ending: Ending) => bus.contacts.map(({ id }) => endPanel(ending, id))
    const panels = [...both('rentre'), ...both('eteint'), ...both('hasard'), ...both('arnaque'), ...both('vu')]
    expect(new Set(panels).size).toBe(9)
    expect(endPanel('vu', 'leo')).toBe(endPanel('vu', 'ines'))
    expect(liarPanel('leo')).not.toBe(liarPanel('ines'))
  })

  it('is made of plain lines and flat colours, hidden from screen readers', () => {
    const endings: Ending[] = ['rentre', 'eteint', 'hasard', 'arnaque', 'vu']
    const all = [
      portrait('leo'), portrait('ines'), streetScene(), ...PLANS.map(campusMap), liarPanel('leo'), liarPanel('ines'),
      ...endings.flatMap((ending) => [endPanel(ending, 'leo'), endPanel(ending, 'ines')]),
    ].join('')
    expect(all).not.toMatch(/undefined|NaN|gradient|filter|<image|https?:/i)
    // Signs are drawings inside a drawing, which hides them too.
    expect(all.match(/<svg(?! class="sign")/g)).toHaveLength(all.match(/<svg[^>]* aria-hidden="true"/g)!.length)
  })
})

it.each(EPISODES)('$id has a cover, the shape of the others', ({ look }) => {
  expect(/viewBox="([^"]+)"/.exec(look.cover())?.[1]).toBe(/viewBox="([^"]+)"/.exec(EPISODES[0].look.cover())?.[1])
  // The player waits, like in the game: no mood, nobody else.
  expect(look.cover()).not.toMatch(/<text|undefined|NaN/)
})

it('nothing is left of the dot matrix', () => {
  expect(existsSync(`${root}src/ui/dots.ts`)).toBe(false)
  for (const path of ['src/main.ts', 'index.html', ...UI]) expect(read(path), path).not.toMatch(/dotMatrix|dot.matrix|\bdots\b/i)
})
