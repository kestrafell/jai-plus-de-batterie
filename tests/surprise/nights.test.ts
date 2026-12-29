import { describe, expect, it } from 'vitest'
import { surprise } from '../../src/episodes/surprise'
import { EXCUSES, against } from '../../src/episodes/surprise/nights'
import type { ExcuseId, Night } from '../../src/episodes/types'
import { FLAVOURS } from '../../src/game/night'
import { answer, newGame, openExcuses, type GameState } from '../../src/game/rules'
import { bestChance, groups, shownBy } from './knowledge'
import { ANY_NIGHT } from './players'

const NIGHTS = surprise.allNights()
const ALL = Object.values(EXCUSES).flat()
const PLACES = EXCUSES.lieu
/** The unsent message aside, each night once. */
const CASES = NIGHTS.filter(({ values }) => values!.jamais === ALL[0])
const holds = ({ truth }: Night, excuse: ExcuseId) => Object.values(truth!).includes(excuse)
const share = (list: readonly Night[], is: (night: Night) => boolean) => list.filter(is).length / list.length

describe('the nights', () => {
  it('are 216 cases, with 81 maps for the two other places and nine unsent messages, all as likely', () => {
    const cases = groups(NIGHTS, (night) => JSON.stringify([night.truth, against(night)]))
    expect(cases).toHaveLength(216)
    expect(new Set(cases.map(({ length }) => length))).toEqual(new Set([81 * 9]))
    expect(new Set(NIGHTS.map(({ values, truth }) => JSON.stringify([values, truth]))).size).toBe(216 * 81 * 9)
    expect(new Set(NIGHTS.map(({ weight }) => weight))).toEqual(new Set([1]))
  })

  it('have one single excuse that holds for each question, and two others, each contradicted by one fact of another source', () => {
    const wrong = CASES.filter((night) => {
      const facts = against(night)
      return !Object.entries(EXCUSES).every(([question, excuses]) => {
        const refused = excuses.filter((excuse) => excuse in facts)
        const sources = new Set(refused.map((excuse) => surprise.facts[facts[excuse]].source))
        return refused.length === 2 && sources.size === 2 && !refused.includes(night.truth![question])
          && refused.every((excuse) => night.values![facts[excuse]] === excuse)
      })
    })
    expect(wrong).toEqual([])
  })

  it('let each excuse hold one time in three, and each source rule out either of the others', () => {
    for (const excuse of ALL) expect(share(CASES, (night) => holds(night, excuse))).toBeCloseTo(1 / 3, 10)
    for (const group of groups(CASES, ({ truth }) => JSON.stringify(truth))) {
      expect(group).toHaveLength(8 * 81)
      const { lieu } = group[0].truth!
      for (const fact of ['photo_lieu', 'message_lieu', 'vocal_bruit', 'message_retour', `plan_${lieu}_bruit`, `plan_${lieu}_retour`]) {
        expect(groups(group, ({ values }) => values![fact]).map(({ length }) => length)).toEqual([4 * 81, 4 * 81])
      }
    }
  })

  it('are drawn with one number, as often as the list says, and read again from their code', () => {
    let calls = 0
    const draw = (at: number) => surprise.drawNight(() => { calls++; return at })
    const total = NIGHTS.length * FLAVOURS
    for (let i = 0; i < total; i += 9973) {
      const { weight, ...night } = NIGHTS[Math.floor(i / FLAVOURS)]
      expect(draw((i + 0.5) / total)).toEqual({ ...night, flavour: i % FLAVOURS })
    }
    expect(calls).toBe(Math.ceil(total / 9973))
    expect(surprise.parseNight(ANY_NIGHT)).toMatchObject({
      truth: { lieu: 'bibliotheque', bruit: 'travaux', retour: 'pied' }, flavour: 0,
      values: { photo_lieu: 'piscine', message_lieu: 'supermarche', vocal_bruit: 'tele', message_retour: 'bus', jamais: 'piscine',
        plan_piscine_bruit: 'enfants', plan_piscine_retour: 'bus', plan_supermarche_bruit: 'tele', plan_supermarche_retour: 'pied',
        plan_bibliotheque_bruit: 'enfants', plan_bibliotheque_retour: 'velo' },
    })
    expect(surprise.parseNight(`${ANY_NIGHT}-2`)).toMatchObject({ flavour: 2 })
    for (const wrong of ['', 'surprise', `${ANY_NIGHT}-3`, `${ANY_NIGHT}-1-1`, ANY_NIGHT.replace('piscine.', 'bibliotheque.'), ANY_NIGHT.replace('-enfants.bus', '-bus.enfants')]) {
      expect(surprise.parseNight(wrong), wrong).toBeUndefined()
    }
  })
})

describe('answers without any fact', () => {
  /** The six ways to try the three excuses of a question. */
  const tries = (excuses: ExcuseId[]) => excuses.flatMap((a) => excuses.flatMap((b) => excuses.flatMap((c) => (new Set([a, b, c]).size === 3 ? [[a, b, c]] : []))))

  it('go through without a slip in 1 of 27, and with one at most in 4 of 27', () => {
    const night = surprise.parseNight(ANY_NIGHT)!
    let clean = 0
    let kept = 0
    let games = 0
    for (const lieu of tries(EXCUSES.lieu)) for (const bruit of tries(EXCUSES.bruit)) for (const retour of tries(EXCUSES.retour)) {
      let state: GameState = { ...newGame(surprise, night, false), arrived: { ines: true, salon: true } }
      for (const excuse of [...lieu, ...bruit, ...retour]) state = answer(surprise, state, excuse)
      games++
      if (state.questions.length > 0) continue
      kept++
      if (state.slips.length === 0) clean++
      expect(openExcuses(surprise, state)).toEqual([])
    }
    expect(clean / games).toBeCloseTo(1 / 27, 10)
    expect(kept / games).toBeCloseTo(4 / 27, 10)
  })
})

describe('someone who reads everything right', () => {
  it('knows the three answers with the four sources, and not with three', () => {
    expect(bestChance(CASES, shownBy(['photo', 'capture', 'vocal', 'plan']))).toBe(1)
    const without = (source: string) => bestChance(CASES, shownBy(['photo', 'capture', 'vocal', 'plan'].filter((id) => id !== source)))
    // Without the photo, a place can be ruled out because its line of the map repeats what is already ruled out.
    expect(without('photo')).toBeCloseTo(7 / 9, 10)
    expect(without('capture')).toBeCloseTo(1 / 3, 10)
    expect(without('vocal')).toBeCloseTo(1 / 2, 10)
    expect(without('plan')).toBeCloseTo(1 / 4, 10)
  })

  it('finds almost nothing at a glance: one source never does better than one night in twelve', () => {
    expect(bestChance(CASES, shownBy([]))).toBeCloseTo(1 / 27, 10)
    for (const { id } of surprise.sources) expect(bestChance(CASES, shownBy([id])), id).toBeLessThanOrEqual(1 / 12 + 1e-9)
  })

  it('cannot do without the place on the map: counting what its three lines name is not enough', () => {
    const others = shownBy(['photo', 'capture', 'vocal'])
    const names = (values: Record<string, string>, question: string) => PLACES.map((place) => values[`plan_${place}_${question}`]).sort().join()
    const counted = (values: Record<string, string>) => `${others(values)} ${names(values, 'bruit')} ${names(values, 'retour')}`
    expect(bestChance(CASES, counted)).toBeLessThan(0.61)
  })

  it('learns nothing from the message that nobody sent, right as often as any excuse, whatever else is on screen', () => {
    for (const unsent of ALL) {
      const nights = NIGHTS.filter(({ values }) => values!.jamais === unsent)
      expect(share(nights, (night) => holds(night, unsent))).toBeCloseTo(1 / 3, 10)
      expect(groups(nights, ({ values, truth }) => JSON.stringify([{ ...values, jamais: '' }, truth]))).toHaveLength(CASES.length)
    }
  })
})
