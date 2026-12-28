import { describe, expect, it } from 'vitest'
import { coloc } from '../../src/episodes/coloc'
import { PHRASES } from '../../src/episodes/coloc/nights'
import type { Contact, Night, WeightedNight } from '../../src/episodes/types'
import { answerTo } from '../../src/game/rules'
import { announcedOf, eventOf, minutesOf, realOf, startOf } from './hours'

const NIGHTS = coloc.allNights()
const CONTACTS = coloc.contacts.map(({ id }) => id)
const TOTAL = NIGHTS.reduce((sum, { weight }) => sum + weight, 0)

const ownerOf = (night: Night): Contact => coloc.points[night.lies[0]].speaker
const orderOf = (night: Night) => [...CONTACTS].sort((one, other) => announcedOf(night, one) - announcedOf(night, other))
const isBehind = (night: Night) => realOf(night, ownerOf(night)) > announcedOf(night, ownerOf(night))
const share = (is: (night: WeightedNight) => boolean) => NIGHTS.reduce((sum, night) => sum + (is(night) ? night.weight : 0), 0) / TOTAL

/** For each value shown about someone: how likely it is, and how likely `is` then is. */
function given(show: (night: Night, who: Contact) => string | number, is: (night: Night, who: Contact) => boolean) {
  const seen = new Map<string | number, { all: number; yes: number }>()
  for (const night of NIGHTS) {
    for (const who of CONTACTS) {
      const value = show(night, who)
      const count = seen.get(value) ?? { all: 0, yes: 0 }
      count.all += night.weight
      if (is(night, who)) count.yes += night.weight
      seen.set(value, count)
    }
  }
  return [...seen].map(([value, { all, yes }]) => ({ value, often: all / TOTAL / CONTACTS.length, odds: yes / all }))
}

const isWrong = (night: Night, who: Contact) => ownerOf(night) === who
/** Everything a fact about an hour says. */
const factOf = ({ values = {} }: Night, who: Contact) =>
  ({ malo: [values.tram_debut, values.tram_duree], jeanne: [values.concert_debut, values.concert_morceaux, values.concert_minutes],
    idriss: [values.machine_debut, values.machine_duree] })[who]!.join(' ')

describe('the nights of the flat', () => {
  it('are 18 432, each different, and each found again by its code', () => {
    expect(NIGHTS).toHaveLength(18_432)
    const codes = NIGHTS.map((night) => ['coloc', ...CONTACTS.map((who) => night.values![`heure_${who}`].replace(':', '')),
      ownerOf(night)[0].toUpperCase(), isBehind(night) ? 'retard' : 'avance', night.odds.join('.') || '0'].join('-'))
    expect(new Set(codes).size).toBe(NIGHTS.length)
    for (let i = 0; i < NIGHTS.length; i += 101) {
      const { weight, ...night } = NIGHTS[i]
      expect(coloc.parseNight(codes[i])).toEqual(night)
      expect(coloc.parseNight(`${codes[i]}-2`)).toEqual({ ...night, flavour: 2 })
    }
    for (const code of ['', 'coloc', 'coloc-2210-2150-2220-J-avance-0-3', 'coloc-2211-2150-2220-J-avance-0', 'coloc-2210-2150-2230-J-avance-0', 'coloc-1930-1940-2000-J-avance-0',
      'coloc-2210-2150-2220-J-avance-HM', 'festival-Z-VK-TF-PZ.PK-121212']) expect(coloc.parseNight(code), code).toBeUndefined()
  })

  it('come as often as they weigh, with each joke as often, in one call', () => {
    const drawn = new Map<string, number>()
    // Two or three times each night with each joke, in proportion to its weight.
    const count = TOTAL * 3
    for (let i = 0; i < count; i++) {
      let calls = 0
      const night = coloc.drawNight(() => (calls++, (i + 0.5) / count))
      if (calls !== 1) throw new Error(`${calls} calls`)
      const keys = [`${orderOf(night).indexOf(ownerOf(night))} ${isBehind(night)}`, `joke ${night.flavour}`, `odds ${night.odds}`, `order ${orderOf(night)}`]
      for (const key of keys) drawn.set(key, (drawn.get(key) ?? 0) + 1 / count)
    }
    const expected = { '0 true': 3 / 15, '1 true': 3 / 15, '2 true': 2 / 15, '0 false': 2 / 15, '1 false': 2 / 15, '2 false': 3 / 15,
      'joke 0': 1 / 3, 'joke 1': 1 / 3, 'joke 2': 1 / 3 }
    for (const [key, odds] of Object.entries(expected)) expect(drawn.get(key), key).toBeCloseTo(odds, 8)
    expect([...drawn].filter(([key]) => key.startsWith('odds')).map(([, odds]) => Math.round(odds * 80))).toEqual(Array(8).fill(10))
    expect([...drawn].filter(([key]) => key.startsWith('order')).map(([, odds]) => Math.round(odds * 60))).toEqual(Array(6).fill(10))
    const { weight, ...last } = NIGHTS.at(-1)!
    expect(coloc.drawNight(() => 1 - Number.EPSILON)).toEqual({ ...last, flavour: 2 })
  })

  it('have three hours in less than an hour, all of the same evening, and one error of exactly an hour', () => {
    for (const night of NIGHTS) {
      const [first, , last] = orderOf(night).map((who) => announcedOf(night, who))
      expect(last - first).toBeLessThan(60)
      for (const who of CONTACTS) {
        const [told, real] = [announcedOf(night, who), realOf(night, who)]
        expect(Math.abs(real - told)).toBe(isWrong(night, who) ? 60 : 0)
        for (const minute of [told, real]) {
          expect(minute).toBeGreaterThanOrEqual(minutesOf('19:30'))
          expect(minute).toBeLessThanOrEqual(minutesOf('23:40'))
        }
      }
      // No doubt either on which moment was the last.
      const [latest, before] = CONTACTS.map((who) => realOf(night, who)).sort((one, other) => other - one)
      expect(latest - before).toBeGreaterThanOrEqual(10)
      expect(realOf(night, night.right)).toBe(latest)
    }
  })

  it('weigh what the design says: who is wrong, which way, and where the key is', () => {
    const rank = (night: Night) => orderOf(night).indexOf(ownerOf(night))
    const ways = [0, 1, 2].map((of) => [true, false].map((behind) => Math.round(share((night) => rank(night) === of && isBehind(night) === behind) * 15)))
    expect(ways).toEqual([[3, 2], [3, 2], [2, 3]])
    const keys = [0, 1, 2].map((of) => share((night) => orderOf(night)[of] === night.right))
    expect(keys.map((odds) => Number(odds.toFixed(6)))).toEqual([0.2, 0.4, 0.4])
    for (const who of CONTACTS) {
      expect(share((night) => ownerOf(night) === who)).toBeCloseTo(1 / 3, 10)
      expect(share((night) => night.right === who)).toBeCloseTo(1 / 3, 10)
    }
  })

  it('make each other detail strange one time in two, whatever the rest', () => {
    const cases = new Map<string, number[]>()
    for (const night of NIGHTS) {
      const { values, lies, right, weight } = night
      const key = JSON.stringify([values, lies, right])
      cases.set(key, [...cases.get(key) ?? [], weight])
      expect(night.odds.every((point) => point.startsWith('O'))).toBe(true)
    }
    expect(cases.size).toBe(18_432 / 8)
    for (const weights of cases.values()) expect(new Set(weights).size + weights.length).toBe(1 + 8)
  })
})

describe('the event of each', () => {
  it('fits the hour of every right phone within five minutes, and is an hour away from the wrong one', () => {
    for (const night of NIGHTS) {
      for (const who of CONTACTS) {
        const after = announcedOf(night, who) - eventOf(night, who)
        // The key was hidden just after the event, or as it began.
        const late = isWrong(night, who) ? after + (isBehind(night) ? 60 : -60) : after
        expect(late).toBeGreaterThanOrEqual(0)
        expect(late).toBeLessThanOrEqual(5)
      }
    }
  })

  it('started before the hour announced, even a wrong one, and after 17:00: nothing shows before the sum', () => {
    for (const night of NIGHTS) {
      for (const who of CONTACTS) {
        expect(announcedOf(night, who) - startOf(night, who)).toBeGreaterThanOrEqual(20)
        expect(startOf(night, who)).toBeGreaterThanOrEqual(minutesOf('17:00'))
      }
    }
  })

  it('started often as long before a wrong hour as before a right one', () => {
    const gaps = { right: [] as number[], behind: [] as number[], ahead: [] as number[] }
    for (const night of NIGHTS) {
      for (const who of CONTACTS) {
        gaps[isWrong(night, who) ? (isBehind(night) ? 'behind' : 'ahead') : 'right'].push(announcedOf(night, who) - startOf(night, who))
      }
    }
    const [least, most] = [Math.min(...new Set(gaps.right)), Math.max(...new Set(gaps.right))]
    expect([least, most]).toEqual([80, 182])
    for (const list of [gaps.behind, gaps.ahead]) {
      const hidden = list.filter((gap) => gap >= least && gap <= most).length / list.length
      expect(hidden).toBeGreaterThan(0.35)
    }
    // Most of what a right phone shows, a wrong one shows too.
    const wrong = new Set([...gaps.behind, ...gaps.ahead].map((gap) => Math.round(gap / 10)))
    expect(gaps.right.filter((gap) => wrong.has(Math.round(gap / 10))).length / gaps.right.length).toBeGreaterThan(0.7)
  })

  it('is told in the same words whenever it falls at the same time: its length says nothing more', () => {
    for (const who of CONTACTS) {
      const facts = new Map<number, Set<string>>()
      for (const night of NIGHTS) facts.set(realOf(night, who), (facts.get(realOf(night, who)) ?? new Set()).add(factOf(night, who)))
      for (const [, words] of facts) expect(words.size).toBe(1)
    }
  })
})

/**
 * An evening has an end, so no draw can hide everything: the earliest hour of all can only come from a phone that is
 * behind, or from a right one. These bounds are what is left, per single hour or fact.
 */
describe('one hour or one fact, alone', () => {
  const far = (list: { often: number; odds: number }[], usual: number) => list.reduce((sum, { often, odds }) => sum + often * Math.abs(odds - usual), 0)

  it.each([
    ['an announced hour', (night: Night, who: Contact) => announcedOf(night, who)],
    ['the hour of an event', (night: Night, who: Contact) => realOf(night, who)],
    ['the start in a fact', (night: Night, who: Contact) => `${who} ${factOf(night, who).slice(0, 5)}`],
    ['a whole fact', (night: Night, who: Contact) => `${who} ${factOf(night, who)}`],
  ])('%s fits a wrong phone as often as a right one', (_what, show) => {
    const seen = given(show, isWrong)
    expect(seen.length).toBeGreaterThan(20)
    expect(far(seen, 1 / 3)).toBeLessThan(0.03)
    // Only the rare hours at both ends of the evening go further.
    for (const { value, often, odds } of seen) if (often > 0.05) expect(Math.abs(odds - 1 / 3), String(value)).toBeLessThan(0.05)
    for (const { value, odds } of seen) expect(Math.abs(odds - 1 / 3), String(value)).toBeLessThan(0.12)
  })

  it('does not find the key more often than trusting the last hour announced', () => {
    // The best guess from the three hours together, for someone who knows every night by heart.
    const guesses = new Map<string, Record<Contact, number>>()
    for (const night of NIGHTS) {
      const key = CONTACTS.map((who) => announcedOf(night, who)).join()
      const found = guesses.get(key) ?? {}
      found[night.right] = (found[night.right] ?? 0) + night.weight
      guesses.set(key, found)
    }
    const best = [...guesses.values()].reduce((sum, found) => sum + Math.max(...Object.values(found)), 0) / TOTAL
    expect(best).toBeGreaterThanOrEqual(0.4)
    expect(best).toBeLessThan(0.45)
  })
})

describe('sending', () => {
  it('only finds the phone with the hour of its owner and the fact of the same event', () => {
    const points = Object.keys(coloc.points)
    const facts = Object.keys(coloc.facts)
    for (let i = 0; i < NIGHTS.length; i += 7) {
      const night = NIGHTS[i]
      const pairs = (answer: string) => points.flatMap((point) =>
        facts.filter((fact) => answerTo(coloc, night, point, fact) === answer).map((fact) => `${point} ${fact}`))
      expect(pairs('dodge')).toEqual(night.lies.map((lie) => `${lie} ${coloc.points[lie].lyingFact}`))
      expect(pairs('explain').sort()).toEqual(night.odds.map((odd) => `${odd} ${coloc.points[odd].oddFact}`).sort())
    }
  })
})

describe('what the notebook starts from', () => {
  it('is the three hiding places with the announced hours, and nothing about the error', () => {
    const night = coloc.parseNight('coloc-2210-2150-2220-J-avance-0')!
    expect(coloc.notebook!(night)).toEqual([
      { who: 'malo', place: 'Chez la voisine', phrase: 'HM', minutes: 22 * 60 + 10 },
      { who: 'jeanne', place: 'La sacoche du vélo', phrase: 'HJ', minutes: 21 * 60 + 50 },
      { who: 'idriss', place: 'La laverie', phrase: 'HI', minutes: 22 * 60 + 20 },
    ])
    for (const who of CONTACTS) expect(PHRASES[who][0]).toBe(coloc.notebook!(night).find((moment) => moment.who === who)!.phrase)
  })
})
