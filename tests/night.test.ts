import { describe, expect, it } from 'vitest'
import { bus } from '../src/episodes/bus'
import type { Night } from '../src/episodes/types'
import { FLAVOURS, drawFrom, pointState } from '../src/game/night'
import * as rules from '../src/game/rules'
import type { Answer } from '../src/game/rules'
import type { Session } from '../src/game/session'
import { play } from './players'

const { drawNight, facts: FACTS } = bus
const NIGHTS = bus.allNights()
const POINTS = Object.keys(bus.points)
const answerTo = (night: Night, point: string, fact: string) => rules.answerTo(bus, night, point, fact)
const speakerOf = (point: string) => bus.points[point].speaker
const liarOf = (night: Night) => (night.right === 'leo' ? 'ines' : 'leo')
const key = ({ right, lies, odds, versions }: Night) =>
  [right, ...lies, ...odds, ...POINTS.map((point) => versions[point])].join('-')

describe('the nights', () => {
  it('are 2 304, all different', () => {
    expect(NIGHTS).toHaveLength(2304)
    expect(new Set(NIGHTS.map(key)).size).toBe(2304)
  })

  it('give the liar a lie and an odd detail, and the other one an odd detail', () => {
    for (const night of NIGHTS) {
      const liar = liarOf(night)
      const { lies: [lie], odds: [oddLiar, oddHonest] } = night
      expect(night.lies).toHaveLength(1)
      expect(speakerOf(lie)).toBe(liar)
      expect(speakerOf(oddLiar)).toBe(liar)
      expect(oddLiar).not.toBe(lie)
      expect(speakerOf(oddHonest)).not.toBe(liar)
      expect(POINTS.map((point) => pointState(night, point)).sort()).toEqual(['lie', 'odd', 'odd', 'ok', 'ok', 'ok'].sort())
    }
  })

  it('are drawn with the same chance each, in one call', () => {
    const drawn = new Set<string>()
    for (let i = 0; i < NIGHTS.length; i++) {
      let calls = 0
      // The middle of each of 2 304 equal parts.
      drawn.add(key(drawNight(() => (calls++, (i + 0.5) / NIGHTS.length))))
      if (calls !== 1) throw new Error(`${calls} calls`)
    }
    expect(drawn.size).toBe(2304)
    expect(key(drawNight(() => 0))).toBe(key(NIGHTS[0]))
    expect(key(drawNight(() => 1 - Number.EPSILON))).toBe(key(NIGHTS[NIGHTS.length - 1]))
  })
})

describe('the jokes', () => {
  it('are drawn in the same call, as often each with every night', () => {
    const drawn = new Map<string, number[]>()
    const total = NIGHTS.length * FLAVOURS
    for (let i = 0; i < total; i++) {
      const night = drawNight(() => (i + 0.5) / total)
      drawn.set(key(night), [...drawn.get(key(night)) ?? [], night.flavour])
    }
    expect(drawn.size).toBe(NIGHTS.length)
    for (const [night, flavours] of drawn) expect(flavours, night).toEqual([0, 1, 2])
  })
})

describe('nights that are not as likely', () => {
  const [first, second, third] = NIGHTS
  const weighted = [{ ...first, weight: 1 }, { ...second, weight: 0.5 }, { ...third, weight: 0.25 }]

  it('come as often as they weigh, with each joke as often', () => {
    const drawn = new Map<string, number[]>()
    let calls = 0
    // Four parts for each unit of a quarter with one of the jokes.
    const total = 7 * FLAVOURS * 4
    for (let i = 0; i < total; i++) {
      const night = drawFrom(weighted, () => (calls++, (i + 0.5) / total))
      const flavours = drawn.get(key(night)) ?? [0, 0, 0]
      flavours[night.flavour]++
      drawn.set(key(night), flavours)
    }
    expect(calls).toBe(total)
    expect([...drawn]).toEqual([[key(first), [16, 16, 16]], [key(second), [8, 8, 8]], [key(third), [4, 4, 4]]])
  })

  it('never draw beyond the last one, nor tell their weight', () => {
    const code = ['A', ...third.lies, ...third.odds, POINTS.map((point) => third.versions[point]).join('')].join('-')
    expect(drawFrom(weighted, () => 1 - Number.EPSILON)).toEqual({ ...bus.parseNight(code), flavour: 2 })
  })

  it('are none in night 1', () => {
    expect(new Set(NIGHTS.map(({ weight }) => weight))).toEqual(new Set([1]))
  })

  it('count as much in the measures as in the draw', () => {
    // Real for one, not for the other: leaving at once for the first person tells them apart.
    const [here] = NIGHTS.filter(({ right }) => right === 'leo')
    const [there] = NIGHTS.filter(({ right }) => right === 'ines')
    const episode = { ...bus, allNights: () => [{ ...here, weight: 3 }, { ...there, weight: 1 }] }
    const toLeo = (session: Session) => session.act('partir_leo')
    expect(play(episode, toLeo, false, 1).home).toBe(0.75)
  })
})

describe('the code of a night', () => {
  it('gives who is real, the lie, the odd details and the versions', () => {
    expect(bus.parseNight('B-L1-L3-I2-121212')).toEqual({
      right: 'ines', lies: ['L1'], odds: ['L3', 'I2'], versions: { L1: 1, L2: 2, L3: 1, I1: 2, I2: 1, I3: 2 }, flavour: 0,
    })
  })

  it('may end with the jokes', () => {
    for (const flavour of [0, 1, 2]) {
      expect(bus.parseNight(`A-I3-I1-L2-212121-${flavour}`)).toEqual({ ...bus.parseNight('A-I3-I1-L2-212121'), flavour })
    }
  })

  it.each([
    '', 'A-hist', 'A-L1-L3-I2-121212', 'B-L1-L1-I2-121212', 'B-L1-L3-I2-121213', 'b-L1-L3-I2-121212', 'B-L1-L3-I2-12121',
    'B-L1-L3-I2-121212-3', 'B-L1-L3-I2-121212-', 'B-L1-L3-I2-121212-1-1', 'B-L1-L3-I2-121212-01', ' B-L1-L3-I2-121212',
  ])('is ignored when it means nothing: « %s »', (code) => {
    expect(bus.parseNight(code)).toBeUndefined()
  })
})

describe('answers', () => {
  it('one pair dodges and two explain, on every night', () => {
    for (const night of NIGHTS) {
      const count: Record<Answer, number> = { dodge: 0, explain: 0, agree: 0, unrelated: 0 }
      for (const point of POINTS) {
        for (const fact of Object.keys(FACTS)) count[answerTo(night, point, fact)]++
      }
      expect(count.dodge).toBe(1)
      expect(count.explain).toBe(2)
      // Ten pairs on the same subject, less the three above.
      expect(count.agree).toBe(7)
      expect(answerTo(night, night.lies[0], bus.points[night.lies[0]].lyingFact)).toBe('dodge')
    }
  })

  const versions = { L1: 1, L2: 1, L3: 1, I1: 1, I2: 1, I3: 1 } as const

  it('separates the two facts of Léo\'s place', () => {
    const lie: Night = { right: 'ines', lies: ['L1'], odds: ['L2', 'I1'], versions, flavour: 0 }
    expect(answerTo(lie, 'L1', 'niveau')).toBe('dodge')
    expect(answerTo(lie, 'L1', 'position')).toBe('agree')
    const odd: Night = { right: 'ines', lies: ['L2'], odds: ['L1', 'I1'], versions, flavour: 0 }
    expect(answerTo(odd, 'L1', 'niveau')).toBe('agree')
    expect(answerTo(odd, 'L1', 'position')).toBe('explain')
  })

  it('never names the liar by answering differently to the lying fact elsewhere', () => {
    const night: Night = { right: 'leo', lies: ['I3'], odds: ['I1', 'L3'], versions, flavour: 0 }
    expect(answerTo(night, 'I3', 'arret')).toBe('dodge')
    expect(answerTo(night, 'I1', 'arret')).toBe('unrelated')
    expect(answerTo(night, 'I2', 'arret')).toBe('unrelated')
    expect(answerTo(night, 'L1', 'arret')).toBe('unrelated')
    expect(answerTo(night, 'I1', 'selfie')).toBe('explain')
    expect(answerTo(night, 'I2', 'soiree')).toBe('agree')
    expect(answerTo(night, 'I2', 'selfie')).toBe('unrelated')
    expect(answerTo(night, 'I2', 'gobelet')).toBe('unrelated')
    expect(answerTo(night, 'I2', 'toString')).toBe('unrelated')
  })

  it('agrees with a phrase about the same thing that is not contradicted', () => {
    for (const night of NIGHTS) {
      for (const [point, fact] of [['L2', 'quiz'], ['L3', 'position'], ['I3', 'rues']] as const) {
        expect(answerTo(night, point, fact)).toBe('agree')
      }
    }
  })
})
