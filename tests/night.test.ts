import { describe, expect, it } from 'vitest'
import { allNights, drawNight, pointState, POINTS } from '../src/game/night'
import { FACTS, answerTo, lyingFact, speakerOf, type Answer, type Night } from '../src/game/rules'

const NIGHTS = allNights()
const liarOf = (night: Night) => (night.truth === 'A' ? 'ines' : 'leo')
const key = ({ truth, lie, oddLiar, oddHonest, versions }: Night) =>
  [truth, lie, oddLiar, oddHonest, ...POINTS.map((point) => versions[point])].join('-')

describe('the nights', () => {
  it('are 2 304, all different', () => {
    expect(NIGHTS).toHaveLength(2304)
    expect(new Set(NIGHTS.map(key)).size).toBe(2304)
  })

  it('give the liar a lie and an odd detail, and the other one an odd detail', () => {
    for (const night of NIGHTS) {
      const liar = liarOf(night)
      expect(speakerOf(night.lie)).toBe(liar)
      expect(speakerOf(night.oddLiar)).toBe(liar)
      expect(night.oddLiar).not.toBe(night.lie)
      expect(speakerOf(night.oddHonest)).not.toBe(liar)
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

describe('answers', () => {
  it('one pair dodges and two explain, on every night', () => {
    for (const night of NIGHTS) {
      const count: Record<Answer, number> = { dodge: 0, explain: 0, agree: 0, unrelated: 0 }
      for (const point of POINTS) {
        for (const fact of Object.keys(FACTS)) count[answerTo(night, point, fact)]++
      }
      expect(count.dodge).toBe(1)
      expect(count.explain).toBe(2)
      // Eleven pairs on the same subject, less the three above.
      expect(count.agree).toBe(8)
      expect(answerTo(night, night.lie, lyingFact(night))).toBe('dodge')
    }
  })

  const versions = { L1: 1, L2: 1, L3: 1, I1: 1, I2: 1, I3: 1 } as const

  it('separates the two facts of Léo\'s place', () => {
    const lie: Night = { truth: 'B', lie: 'L1', oddLiar: 'L2', oddHonest: 'I1', versions }
    expect(answerTo(lie, 'L1', 'niveau')).toBe('dodge')
    expect(answerTo(lie, 'L1', 'position')).toBe('agree')
    const odd: Night = { truth: 'B', lie: 'L2', oddLiar: 'L1', oddHonest: 'I1', versions }
    expect(answerTo(odd, 'L1', 'niveau')).toBe('agree')
    expect(answerTo(odd, 'L1', 'position')).toBe('explain')
  })

  it('never names the liar by answering differently to the lying fact elsewhere', () => {
    const night: Night = { truth: 'A', lie: 'I3', oddLiar: 'I1', oddHonest: 'L3', versions }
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
      for (const [point, fact] of [['L2', 'quiz'], ['L3', 'duree'], ['L3', 'position'], ['I3', 'rues']] as const) {
        expect(answerTo(night, point, fact)).toBe('agree')
      }
    }
  })
})
