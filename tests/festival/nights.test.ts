import { describe, expect, it } from 'vitest'
import { festival } from '../../src/episodes/festival'
import { PHRASES } from '../../src/episodes/festival/nights'
import type { PointId, WeightedNight } from '../../src/episodes/types'
import { answerTo } from '../../src/game/rules'

const NIGHTS = festival.allNights()
const POINTS = Object.keys(festival.points)
const CONTACTS = festival.contacts.map(({ id }) => id)
const PERSONAL = ['PZ', 'PK', 'PF']
const SHARED = [['TZ', 'TF'], ['VK', 'VZ'], ['NF', 'NK']]

/** The version that the facts confirm. */
const truthOf = ({ lies, versions }: WeightedNight, point: PointId) => (lies.includes(point) ? 3 - versions[point] : versions[point])

/** How much each thing weighs in the draw, for each person who may be there. */
function weigh(show: (night: WeightedNight) => string[]) {
  const weights = new Map<string, number[]>()
  for (const night of NIGHTS) {
    for (const thing of show(night)) {
      const byRight = weights.get(thing) ?? CONTACTS.map(() => 0)
      byRight[CONTACTS.indexOf(night.right)] += night.weight
      weights.set(thing, byRight)
    }
  }
  return weights
}

const sameForAll = (weights: Map<string, number[]>) => {
  for (const [thing, byRight] of weights) expect(new Set(byRight).size, `${thing}: ${byRight}`).toBe(1)
}

describe('the nights of the festival', () => {
  it('are 9 600, each with a code of its own', () => {
    expect(NIGHTS).toHaveLength(9600)
    const { right, lies, odds, versions } = festival.parseNight('festival-Z-VK-TF-PZ.PK-121212-2')!
    expect({ right, lies, odds }).toEqual({ right: 'zoe', lies: ['VK', 'TF'], odds: ['PZ', 'PK'] })
    expect(versions).toEqual({ TZ: 1, TF: 2, VK: 1, VZ: 2, NF: 1, NK: 1, PZ: 2, PK: 1, PF: 2 })
    for (const code of ['festival-Z-TZ-TF-0-121212', 'festival-Z-VK-TF-PZ.PK-121212-3', 'B-L1-L3-I2-121212', '']) {
      expect(festival.parseNight(code), code).toBeUndefined()
    }
    expect(new Set(NIGHTS.map(({ weight, ...night }) => JSON.stringify(night))).size).toBe(9600)
  })

  it('give one false phrase to each of the two others, every case as likely', () => {
    const cases = weigh(({ right, lies, versions }) => [JSON.stringify([right, lies, versions])])
    expect(cases.size).toBe(1728)
    expect(new Set([...cases.values()].map((byRight) => byRight.reduce((a, b) => a + b))).size).toBe(1)
    for (const { right, lies } of NIGHTS) {
      expect(lies.map((lie) => festival.points[lie].speaker)).toEqual(CONTACTS.filter((id) => id !== right))
    }
  })

  it('show no phrase, no fact, and no set of facts more often when someone is there', () => {
    sameForAll(weigh(({ versions }) => POINTS.map((point) => point + versions[point])))
    sameForAll(weigh(({ odds }) => PERSONAL.map((point) => point + odds.includes(point))))
    const facts = weigh((night) => [POINTS.map((point) => truthOf(night, point)).join('') + night.odds])
    expect(facts.size).toBe(64 * 8)
    sameForAll(facts)
  })

  it('make two people contradict each other when just one of them is wrong', () => {
    for (const night of NIGHTS) {
      for (const [one, other] of SHARED) {
        expect(truthOf(night, one)).toBe(truthOf(night, other))
        const wrong = night.lies.filter((lie) => lie === one || lie === other).length
        expect(night.versions[one] !== night.versions[other]).toBe(wrong === 1)
      }
    }
  })

  it('only let the false phrases dodge, and only the strange true ones explain', () => {
    const facts = Object.keys(festival.facts)
    for (const night of NIGHTS) {
      const pairs = (answer: string) => POINTS.flatMap((point) =>
        facts.filter((fact) => answerTo(festival, night, point, fact) === answer).map(() => point)).sort()
      expect(pairs('dodge')).toEqual([...night.lies].sort())
      expect(pairs('explain')).toEqual([...night.odds].sort())
    }
  })

  it('know who says what', () => {
    for (const who of CONTACTS) for (const point of PHRASES[who]) expect(festival.points[point].speaker).toBe(who)
  })
})
