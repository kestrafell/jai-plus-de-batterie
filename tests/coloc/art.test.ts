import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { coloc } from '../../src/episodes/coloc'
import { endPanel, momentPanel, timetable } from '../../src/episodes/coloc/art'
import { readTimetable } from '../../src/episodes/coloc/map'
import type { Ending, Night } from '../../src/episodes/types'
import { clockTime } from '../../src/game/clock'
import { FLAVOURS } from '../../src/game/night'
import { Session } from '../../src/game/session'
import { Story } from '../../src/story/story'
import { wait } from '../players'
import { eventOf } from './hours'

const { look } = coloc
const CONTACTS = coloc.contacts.map(({ id }) => id)
const ENDINGS = Object.keys(coloc.endings) as Ending[]
const NIGHTS = coloc.allNights()
const NIGHT = coloc.parseNight('coloc-2210-2150-2220-J-avance-0')!

const wordsOf = (markup: string) => [...markup.matchAll(/<text[^>]*>([^<]*)</g)].map(([, text]) => text)
const factsOf = (night: Night) =>
  new Story(coloc, night).play('check_tram').flatMap(({ fact, text }) => (fact ? [{ id: fact, source: 'tram', text }] : []))

describe('the three faces', () => {
  it('have the same eyes, the same mouth and the same size', () => {
    const features = (markup: string) => /<g class="features".*?<\/g>/.exec(markup)?.[0]
    expect(features(look.portrait(CONTACTS[0]))).toMatch(/<path/)
    expect(new Set(CONTACTS.map((who) => features(look.portrait(who)))).size).toBe(1)
    expect(new Set(CONTACTS.map((who) => /viewBox="[^"]+"/.exec(look.portrait(who))?.[0])).size).toBe(1)
    expect(new Set(CONTACTS.map((who) => look.portrait(who))).size).toBe(3)
  })
})

describe('the timetable', () => {
  it('gives the first tram and how long after comes the last, never the hour that makes', () => {
    for (const night of NIGHTS.filter((_, i) => i % 101 === 0)) {
      const plan = readTimetable(factsOf(night))
      const words = wordsOf(look.map.draw!(factsOf(night)))
      expect([plan.first, plan.after]).toEqual([night.values!.tram_debut, night.values!.tram_duree])
      expect(words).toEqual(expect.arrayContaining([plan.first, plan.after]))
      expect(words.filter((word) => /\d\d:\d\d/.test(word))).toEqual([plan.first])
      expect(words.join(' ')).not.toContain(clockTime(eventOf(night, 'malo')))
    }
  })

  it('has a sticker for each joke, and nothing else changes', () => {
    const drawn = Array.from({ length: FLAVOURS }, (_, flavour) => timetable(readTimetable(factsOf({ ...NIGHT, flavour }))))
    expect(new Set(drawn).size).toBe(FLAVOURS)
    expect(new Set(drawn.map((markup) => wordsOf(markup).join())).size).toBe(1)
  })
})

describe('what is on screen before the end', () => {
  it('stays the same when only the real hours change', () => {
    const shown = (truth: Night['truth']) => {
      const night = { ...NIGHT, truth }
      const session = new Session(coloc, night, true)
      const views: unknown[] = [coloc.notebook!(night), session.view()]
      wait(session, 21)
      for (const { id } of coloc.sources) session.act(id)
      views.push(session.view())
      session.confront('jeanne', 'HJ', 'affiche')
      views.push(session.view())
      expect(session.view().state).toMatchObject({ proven: ['HJ'], ending: null })
      // The night travels with the view: everything else must be the same.
      return JSON.stringify(views, (key, value) => (key === 'truth' ? undefined : value))
    }
    const others = { malo: '20:00', jeanne: '19:00', idriss: '18:00' }
    expect(shown(others) === shown(NIGHT.truth)).toBe(true)
    // The end does read them.
    expect(look.reveal({ ...NIGHT, truth: others }, ['HJ'])).not.toEqual(look.reveal(NIGHT, ['HJ']))
  })

  it('cannot: only the draw and the end know them, tonight or on another night', () => {
    const src = fileURLToPath(new URL('../../src/', import.meta.url))
    const reading = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((name) => name.endsWith('.ts') && !name.includes('festival') && /\btruth\b/.test(readFileSync(src + name, 'utf8').replace(/\/\*[^]*?\*\/|\/\/.*/g, '')))
    expect(reading.map((name) => name.replaceAll('\\', '/')).sort()).toEqual(['episodes/coloc/look.ts', 'episodes/coloc/nights.ts', 'episodes/surprise/nights.ts', 'episodes/types.ts'])
    // In the look, the drawings of the night take no night.
    expect(look.scene).toHaveLength(0)
    expect(look.portrait(CONTACTS[0])).toBe(look.portrait(CONTACTS[0]))
  })

  it('has no clock and no key in the scene, on the cover or on a face', () => {
    for (const markup of [look.cover(), look.scene(0), ...CONTACTS.map((who) => look.portrait(who))]) expect(markup).not.toMatch(/<text|\d\d:\d\d/)
  })
})

describe('the drawings of the end', () => {
  it('have one panel per ending, and per place where the text differs', () => {
    const drawn = (ending: Ending) => new Set(CONTACTS.map((who) => endPanel(ending, who, who))).size
    expect(Object.fromEntries(ENDINGS.map((ending) => [ending, drawn(ending)]))).toEqual({ rentre: 3, eteint: 3, arnaque: 3, hasard: 3, vu: 1 })
    expect(new Set(ENDINGS.flatMap((ending) => CONTACTS.map((who) => endPanel(ending, who, who)))).size).toBe(13)
  })

  it('of an empty place show the place, not where the key was', () => {
    expect(endPanel('arnaque', 'malo', 'jeanne')).toBe(endPanel('arnaque', 'idriss', 'jeanne'))
  })

  it('give the three moments in their real order, with what the wrong phone showed', () => {
    const [{ panel }] = look.reveal(NIGHT, ['HJ'])
    const items = panel.split('<li>').slice(1)
    expect(items.map((item) => /<b>(.*?)<\/b>/.exec(item)![1])).toEqual(['20:50', '22:10', '22:20'])
    for (const [i, who] of ['jeanne', 'malo', 'idriss'].entries()) expect(items[i]).toContain(momentPanel(who))
    expect(panel.match(/et non \d\d:\d\d/g)).toEqual(['et non 21:50'])
    expect(items[0]).toContain('et non')
  })

  it('are made of plain lines and flat colours, hidden from screen readers', () => {
    const all = [...CONTACTS.map((who) => look.portrait(who)), look.scene(0), look.cover(), ...CONTACTS.map(momentPanel), look.map.draw!(factsOf(NIGHT)),
      ...ENDINGS.flatMap((ending) => CONTACTS.map((who) => endPanel(ending, who, who)))].join('')
    expect(all).not.toMatch(/undefined|NaN|gradient|filter|<image|https?:/i)
    expect(all.match(/<svg(?! class="sign")/g)).toHaveLength(all.match(/<svg[^>]* aria-hidden="true"/g)!.length)
  })
})
