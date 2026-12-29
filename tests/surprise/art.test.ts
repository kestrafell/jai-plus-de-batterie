import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { FRIENDS } from '../../src/episodes/friends'
import { surprise } from '../../src/episodes/surprise'
import { endPanel, livingRoomScene, portrait } from '../../src/episodes/surprise/art'
import { readPlaces } from '../../src/episodes/surprise/map'
import { EXCUSES } from '../../src/episodes/surprise/nights'
import type { Ending, Night } from '../../src/episodes/types'
import { FLAVOURS } from '../../src/game/night'
import { Session } from '../../src/game/session'
import { Story, standing } from '../../src/story/story'
import { wait } from '../players'
import { ANY_NIGHT } from './players'

const { look } = surprise
const NIGHT = surprise.parseNight(ANY_NIGHT)!
const ENDINGS = Object.keys(surprise.endings) as Ending[]
const JOKES = Array.from({ length: FLAVOURS }, (_, flavour) => flavour)
const SPEAKERS = surprise.contacts.flatMap(({ id, members = [] }) => [id, ...members.map((member) => member.id)])
const factsOf = (night: Night) =>
  new Story(surprise, night).play('check_plan').flatMap((line) => (line.fact ? [{ id: line.fact, source: 'plan', text: standing(line) }] : []))
/** One night in some hundreds, whatever holds. */
const NIGHTS = surprise.allNights().filter((_, i) => i % 997 === 0)

describe('the map', () => {
  it('gives each fact to its own place, word for word, with a sign for each notice', () => {
    for (const night of NIGHTS) {
      const facts = factsOf(night)
      const places = readPlaces(facts)
      expect(places.map(({ id }) => id)).toEqual(EXCUSES.lieu)
      for (const { id, name, landmark, notices } of places) {
        expect(landmark).toBe(night.values![`plan_${id}_porte`])
        const told = facts.filter((fact) => fact.id.startsWith(`plan_${id}_`)).map(({ text }) => text.replace(`${name}. `, '')).join(' ')
        const [door, ...others] = notices.map((notice) => `${notice.name} : ${notice.text}`)
        expect(`${door.replace('Porte : une seule, ', `${name} : une seule porte, `)} ${others.join(' ')}`).toBe(told)
        // As many lines everywhere: a place with less would look freer.
        expect(notices).toHaveLength(5)
        expect(new Set(notices.map(({ sign }) => sign)).size).toBe(5)
      }
    }
  })

  it('draws the same sign for a notice that rules out and for one that allows', () => {
    const signs = new Map<string, Set<string>>()
    for (const night of NIGHTS) {
      for (const { notices } of look.map.places!(factsOf(night))) {
        for (const { name, sign } of notices) if (name !== 'Porte') signs.set(name, (signs.get(name) ?? new Set()).add(sign))
      }
    }
    expect([...signs.keys()].sort()).toEqual(['Bus', 'Chant', 'Enfants', 'Passerelle', 'Télé', 'Vélos'])
    for (const [name, drawn] of signs) expect(drawn.size, name).toBe(1)
    // One pen: no colour could be read as good or bad.
    for (const drawn of signs.values()) expect([...drawn].join('')).not.toMatch(/class="(?!art |ink")/)
  })
})

describe('what is on screen before the end', () => {
  /** Everything shown by a game with a slip, whatever the night says of what holds. */
  const shown = (truth: Night['truth']) => {
    const night = { ...NIGHT, truth }
    const session = new Session(surprise, night, true)
    const views: unknown[] = [session.view(), look.scene(night.flavour), look.cover()]
    wait(session, 21)
    for (const { id } of surprise.sources) session.act(id)
    views.push(session.view(), look.map.places!(session.view().facts))
    return JSON.stringify(views, (key, value) => (key === 'truth' ? undefined : value))
  }

  it('is the same whatever holds, until an answer is judged', () => {
    const others = { lieu: 'piscine', bruit: 'tele', retour: 'bus' }
    expect(shown(others) === shown(NIGHT.truth)).toBe(true)
    // The end does know.
    expect(surprise.ask!.holds({ ...NIGHT, truth: others })).not.toEqual(surprise.ask!.holds(NIGHT))
  })

  it('cannot tell: only the end screen asks what held', () => {
    const src = fileURLToPath(new URL('../../src/', import.meta.url))
    const asking = readdirSync(src, { recursive: true, encoding: 'utf8' }).map((name) => name.replaceAll('\\', '/'))
      .filter((name) => name.endsWith('.ts') && /\bholds\b/.test(readFileSync(src + name, 'utf8').replace(/\/\*[^]*?\*\/|\/\/.*/g, '')))
      // In the drawings, a hand holds something.
      .filter((name) => !/(\/art|parts|friends)\.ts$/.test(name))
    expect(asking.sort()).toEqual(['episodes/surprise/index.ts', 'episodes/surprise/nights.ts', 'episodes/types.ts', 'ui/end.ts'])
  })

  it('gives everybody the same eyes and the same mouth until an answer is judged', () => {
    const features = (markup: string) => /<g class="features".*?<\/g>/.exec(markup)?.[0]
    const people = SPEAKERS.filter((who) => who !== 'salon')
    expect(people.every((who) => who in FRIENDS)).toBe(true)
    expect(new Set(people.map((who) => features(portrait(who)))).size).toBe(1)
    expect(new Set(people.map((who) => portrait(who))).size).toBe(7)
    expect(new Set(SPEAKERS.map((who) => /viewBox="[^"]+"/.exec(portrait(who))?.[0])).size).toBe(1)
    // The group is several people.
    expect(portrait('salon').match(/class="features"/g)!.length).toBeGreaterThanOrEqual(3)
  })
})

describe('the drawings', () => {
  it('hide six people in the living room, and a leg only when the jokes speak of it', () => {
    const [box, ...lamps] = JOKES.map(livingRoomScene)
    expect(new Set(lamps).size).toBe(1)
    expect(box).not.toBe(lamps[0])
    for (const scene of [box, ...lamps]) expect(scene.match(/class="shade"/g)).toHaveLength(12)
    // The candles wait: nothing burns before the party.
    expect(look.cover().match(/class="shade"/g)).toHaveLength(6)
  })

  it('of the end change with the jokes where its text does', () => {
    const drawn = (ending: Ending) => new Set(JOKES.map((flavour) => endPanel(ending, flavour))).size
    expect(Object.fromEntries(ENDINGS.map((ending) => [ending, drawn(ending)]))).toEqual({ rentre: 3, eteint: 1, hasard: 1, arnaque: 3, vu: 1 })
    const height = (markup: string) => Number(/viewBox="0 0 328 (\d+)"/.exec(markup)![1])
    // The last page of the album is the largest.
    for (const ending of ENDINGS.filter((other) => other !== 'rentre')) expect(height(endPanel('rentre', 0))).toBeGreaterThan(1.5 * height(endPanel(ending, 0)))
  })

  it('show the cake each time the party starts too early, and keep yellow, the colour of the player in high contrast, off the map', () => {
    // The five candles, which nobody has lit.
    for (const flavour of JOKES) expect(endPanel('arnaque', flavour).match(/class="sky" d="M-?\d+(\.5)? -30V-44H/g)).toHaveLength(5)
    const map = look.map.places!(factsOf(NIGHT)).flatMap(({ drawing, notices }) => [drawing, ...notices.map(({ sign }) => sign)])
    expect(map.join('')).not.toMatch(/class="lamp"/)
  })

  it('are made of plain lines and flat colours, hidden from screen readers', () => {
    const places = look.map.places!(factsOf(NIGHT))
    const all = [...SPEAKERS.map((who) => portrait(who)), ...JOKES.map(livingRoomScene), look.cover(),
      ...places.flatMap(({ drawing, notices }) => [drawing, ...notices.map(({ sign }) => sign)]),
      ...ENDINGS.flatMap((ending) => JOKES.map((flavour) => endPanel(ending, flavour)))].join('')
    expect(all).not.toMatch(/undefined|NaN|gradient|filter|<image|<text|https?:/i)
    expect(all.match(/<svg(?! class="sign")/g)).toHaveLength(all.match(/<svg[^>]* aria-hidden="true"/g)!.length)
  })
})
