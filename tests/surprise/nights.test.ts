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
const holds = ({ truth }: Night, excuse: ExcuseId) => Object.values(truth!).includes(excuse)
const share = (list: readonly Night[], is: (night: Night) => boolean) => list.filter(is).length / list.length
/** Six coins: what each line of the map allows. */
const TOSSES = 2 ** 6
const keyOf = (night: Night) => JSON.stringify([night.truth, night.values])
const doorsOf = ({ values }: Night) => PLACES.map((place) => values![`plan_${place}_porte`]).join('.')

describe('the nights', () => {
  it('are 216 cases, with six ways to set the doors and 81 maps for the two other places, all as likely', () => {
    const cases = groups(NIGHTS, (night) => JSON.stringify([night.truth, Object.keys(against(night))]))
    expect(cases).toHaveLength(216)
    for (const nights of cases) expect(groups(nights, doorsOf).map(({ length }) => length)).toEqual(Array(6).fill(81))
    expect(new Set(NIGHTS.map(keyOf)).size).toBe(216 * 6 * 81)
    expect(new Set(NIGHTS.map(({ weight }) => weight))).toEqual(new Set([1]))
  })

  it('have one single excuse that holds for each question, and two others, contradicted from two different sources', () => {
    const wrong = NIGHTS.filter((night) => {
      const facts = against(night)
      const sourcesOf = (excuse: ExcuseId) => facts[excuse].map((fact) => surprise.facts[fact].source)
      return !Object.entries(EXCUSES).every(([question, excuses]) => {
        const refused = excuses.filter((excuse) => excuse in facts)
        return refused.length === 2 && !refused.includes(night.truth![question])
          && new Set(refused.map((excuse) => sourcesOf(excuse)[0])).size === 2
          // A place takes a watcher and a door.
          && refused.every((excuse) => sourcesOf(excuse).slice(1).join() === (question === 'lieu' ? 'plan' : ''))
      })
    })
    expect(wrong).toEqual([])
  })

  it('refuse a place by the landmark that somebody watches and that its own door faces', () => {
    for (const night of NIGHTS) {
      const refused = PLACES.filter((place) => place !== night.truth!.lieu).map((place) => {
        const [watcher, door] = against(night)[place]
        return door === `plan_${place}_porte` && night.values![watcher] === night.values![door] ? watcher : ''
      })
      if (refused.sort().join() !== 'message_repere,photo_repere') throw new Error(keyOf(night))
    }
  })

  it('let each excuse hold one time in three, and each source rule out either of the others', () => {
    for (const excuse of ALL) expect(share(NIGHTS, (night) => holds(night, excuse))).toBeCloseTo(1 / 3, 10)
    for (const group of groups(NIGHTS, ({ truth }) => JSON.stringify(truth))) {
      const { lieu } = group[0].truth!
      const ruled = [...['photo_repere', 'message_repere'].map((fact) => (night: Night) => PLACES.find((place) => against(night)[place]?.[0] === fact)!),
        ...['vocal_bruit', 'message_retour', `plan_${lieu}_bruit`, `plan_${lieu}_retour`].map((fact) => ({ values }: Night) => values![fact])]
      for (const by of ruled) expect(groups(group, by).map(({ length }) => length)).toEqual([group.length / 2, group.length / 2])
    }
  })

  it('are drawn with one number, from the whole list with any unsent message, and read again from their code', () => {
    let calls = 0
    const rules = ({ truth, values }: Night) => JSON.stringify([truth, Object.entries(values!).filter(([name]) => !/^(jamais|permis)/.test(name))])
    const listed = new Set(NIGHTS.map(rules))
    const drawn = Array.from({ length: 2000 }, (_, i) => surprise.drawNight(() => { calls++; return (i + 0.5) / 2000 }))
    expect(calls).toBe(2000)
    for (const night of drawn) expect(listed).toContain(rules(night))
    expect(new Set(drawn.map(keyOf)).size).toBe(2000)
    // The first 27 only differ by their unsent message and their jokes.
    const total = NIGHTS.length * TOSSES * 9 * FLAVOURS
    const row = Array.from({ length: 27 }, (_, i) => surprise.drawNight(() => (i + 0.5) / total))
    expect(new Set(row.map(({ values, flavour }) => `${values!.jamais} ${flavour}`)).size).toBe(27)
    const cases = Array.from({ length: 216 }, (_, i) => surprise.drawNight(() => (i + 0.5) / 216))
    expect(new Set(cases.map((night) => JSON.stringify([night.truth, Object.keys(against(night))]))).size).toBe(216)
    expect(surprise.parseNight(ANY_NIGHT)).toMatchObject({
      truth: { lieu: 'bibliotheque', bruit: 'chorale', retour: 'pied' }, flavour: 0,
      values: { photo_repere: 'poste', message_repere: 'cinema', vocal_bruit: 'tele', message_retour: 'bus', jamais: 'piscine', permis_piscine_bruit: 'tele', permis_piscine_retour: 'pied', permis_bibliotheque_bruit: 'chorale',
        plan_piscine_porte: 'poste', plan_piscine_bruit: 'enfants', plan_piscine_retour: 'bus',
        plan_supermarche_porte: 'cinema', plan_supermarche_bruit: 'tele', plan_supermarche_retour: 'pied',
        plan_bibliotheque_porte: 'fontaine', plan_bibliotheque_bruit: 'enfants', plan_bibliotheque_retour: 'velo' },
    })
    expect(surprise.parseNight(`${ANY_NIGHT}-2`)).toMatchObject({ flavour: 2 })
    for (const wrong of ['', 'surprise', `${ANY_NIGHT}-3`, `${ANY_NIGHT}-1-1`, ANY_NIGHT.replace('piscine.', 'bibliotheque.'),
      ANY_NIGHT.replace('-enfants.bus', '-bus.enfants'), ANY_NIGHT.replace('poste.', 'cinema.'), ANY_NIGHT.replace('-121122', ''), ANY_NIGHT.replace('-121122', '-021122')]) {
      expect(surprise.parseNight(wrong), wrong).toBeUndefined()
    }
  })
})

describe('what a line of the map allows', () => {
  const LINES = PLACES.flatMap((place) => ['bruit', 'retour'].map((question) => `${place}_${question}`))
  const other = { bruit: 'retour', retour: 'bruit' }
  const MAPS = 81 * 6
  /** The real draw, for one case, one map and one toss, with the same doors, unsent message and jokes. */
  const drawn = (one: number, map: number, toss: number) => {
    const count = MAPS * TOSSES * 9 * FLAVOURS
    return surprise.drawNight(() => (one * count + (map * 6 * TOSSES + toss) * 9 * FLAVOURS + 0.5) / (216 * count))
  }

  it('is one of the two other excuses, by six coins that owe nothing to one another nor to the rest', () => {
    const seen = [0, 100, 215].flatMap((one) => [0, 47, 80].map((map) => Array.from({ length: TOSSES }, (_, toss) => drawn(one, map, toss).values!)))
    for (const tosses of seen) {
      expect(new Set(tosses.map((values) => LINES.map((line) => values[`permis_${line}`]).join())).size).toBe(TOSSES)
      for (const line of LINES) {
        const allowed = groups(tosses, (values) => values[`permis_${line}`])
        expect(allowed.map(({ length }) => length)).toEqual([TOSSES / 2, TOSSES / 2])
        expect(new Set([tosses[0][`plan_${line}`], ...allowed.map(([values]) => values[`permis_${line}`])]).size).toBe(3)
      }
    }
  })

  it.each(['bruit', 'retour'] as const)('does not help to guess, on the real draw: %s', (question) => {
    // The other question stays the same, and its coins too: 36 cases, 81 maps, 8 tosses.
    const bits = question === 'bruit' ? [32, 8, 2] : [16, 4, 1]
    const cases = Array.from({ length: 216 }, (_, one) => one).filter((one) => {
      const night = drawn(one, 0, 0)
      return night.truth![other[question]] === EXCUSES[other[question]][0]
        && Object.keys(against(night)).indexOf(EXCUSES[other[question]][1]) < Object.keys(against(night)).indexOf(EXCUSES[other[question]][2])
    })
    expect(cases).toHaveLength(36)
    const nights = cases.flatMap((one) => Array.from({ length: 81 }, (_, map) => map).flatMap((map) => Array.from({ length: 8 }, (_, toss) =>
      drawn(one, map, bits.reduce((sum, bit, i) => sum + (toss & (1 << i) ? bit : 0), 0)))))
    for (const sources of [['plan'], ['vocal', 'plan'], ['capture', 'plan'], ['capture', 'vocal', 'plan']]) {
      const plain = shownBy(sources)
      const withAllowed = (values: Record<string, string>) => `${plain(values)} ${LINES.map((line) => values[`permis_${line}`]).join()}`
      expect(bestChance(nights, withAllowed), sources.join()).toBeCloseTo(bestChance(nights, plain), 10)
    }
  })

  it('leaves the name of an excuse useless: the right line names the one that holds half the time', () => {
    for (const question of ['bruit', 'retour'] as const) {
      const named = share(NIGHTS, ({ truth, values }) => values![`permis_${truth!.lieu}_${question}`] === truth![question])
      expect(named).toBeCloseTo(0.5, 1)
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

describe('questions', () => {
  it('are only open once Inès has written', () => {
    const before = newGame(surprise, surprise.parseNight(ANY_NIGHT)!, true)
    expect(openExcuses(surprise, before)).toEqual([])
    expect(answer(surprise, before, 'bibliotheque')).toBe(before)
    expect(openExcuses(surprise, { ...before, arrived: { ines: true, salon: false } })).toEqual(EXCUSES.lieu)
  })
})

describe('someone who reads everything right', () => {
  const ALL_FOUR = ['photo', 'capture', 'vocal', 'plan']
  const without = (source: string) => bestChance(NIGHTS, shownBy(ALL_FOUR.filter((id) => id !== source)))

  it('knows the three answers with the four sources, and not with three', () => {
    expect(bestChance(NIGHTS, shownBy(ALL_FOUR))).toBe(1)
    // Without the photo, a place can be ruled out because its line of the map repeats what is already ruled out.
    expect(without('photo')).toBeCloseTo(7 / 9, 10)
    expect(without('capture')).toBeCloseTo(1 / 3, 10)
    expect(without('vocal')).toBeCloseTo(1 / 2, 10)
    // Nothing on the place at all.
    expect(without('plan')).toBeCloseTo(1 / 12, 10)
  })

  it('knows nothing of the place without the map, and nothing at a glance', () => {
    for (const seen of [[], ['photo']]) expect(bestChance(NIGHTS, shownBy(seen))).toBeCloseTo(1 / 27, 10)
    // Only what the capture says of the way back.
    expect(bestChance(NIGHTS, shownBy(['photo', 'capture']))).toBeCloseTo(1 / 18, 10)
    for (const { id } of surprise.sources) expect(bestChance(NIGHTS, shownBy([id])), id).toBeLessThanOrEqual(1 / 12 + 1e-9)
    // The doors alone, by any name.
    expect(bestChance(NIGHTS, (values) => PLACES.map((place) => values[`plan_${place}_porte`]).join())).toBeCloseTo(1 / 27, 10)
  })

  it('cannot do without the place on the map: counting what its three lines name is not enough', () => {
    const others = shownBy(['photo', 'capture', 'vocal'])
    const names = (values: Record<string, string>, question: string) => PLACES.map((place) => values[`plan_${place}_${question}`]).sort().join()
    const doors = (values: Record<string, string>) => PLACES.map((place) => values[`plan_${place}_porte`]).join()
    const counted = (values: Record<string, string>) => `${others(values)} ${doors(values)} ${names(values, 'bruit')} ${names(values, 'retour')}`
    expect(bestChance(NIGHTS, counted)).toBeLessThan(0.61)
  })

  it('learns nothing from the message that nobody sent, right as often as any excuse', () => {
    expect(bestChance(NIGHTS, ({ jamais }) => jamais)).toBeCloseTo(1 / 27, 10)
    for (const nights of groups(NIGHTS, ({ values }) => values!.jamais)) {
      expect(nights).toHaveLength(NIGHTS.length / 9)
      expect(share(nights, (night) => holds(night, night.values!.jamais))).toBeCloseTo(1 / 3, 10)
      expect(groups(nights, (night) => `${JSON.stringify(night.truth)} ${doorsOf(night)}`).map(({ length }) => length)).toEqual(Array(27 * 6).fill(72))
    }
  })
})
