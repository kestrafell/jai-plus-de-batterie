import { describe, expect, it } from 'vitest'
import { bus } from '../src/episodes/bus'
import type { Episode, Night } from '../src/episodes/types'
import * as rules from '../src/game/rules'
import { arrive, canAfford, canLeave, hear, isProven, leave, spend, type GameState } from '../src/game/rules'

/** The rules with night 1. */
const on = <Rest extends unknown[], Result>(rule: (episode: Episode, ...rest: Rest) => Result) =>
  (...rest: Rest) => rule(bus, ...rest)
const [newGame, tick, toggleEco] = [on(rules.newGame), on(rules.tick), on(rules.toggleEco)]
const [canCheck, check] = [on(rules.canCheck), on(rules.check)]
const [canConfront, confront] = [on(rules.canConfront), on(rules.confront)]
const CONFRONT_COST = bus.prices.confront

const versions = { L1: 1, L2: 1, L3: 1, I1: 1, I2: 1, I3: 1 } as const
/** Inès lies about where they met, her photo is odd. Léo's position is odd. */
const A: Night = { right: 'leo', lies: ['I2'], odds: ['I1', 'L1'], versions, flavour: 0 }
const B: Night = { right: 'ines', lies: ['L2'], odds: ['L1', 'I1'], versions, flavour: 0 }
const costs: Record<string, number> = { hist: 18, photo: 12, vocal: 12, carte: 20 }

const ready = (s: GameState) => hear(hear(arrive(arrive(s, 'leo'), 'ines'), 'L2'), 'I2')
const g = ready(newGame(A, true))
const free = ready(newGame(A, false))
const withHistory = check(g, 'hist', 18)
const proven = confront(withHistory, 'I2', 'soiree')

describe('battery and time', () => {
  it('starts at 100 with a time limit and 82 without', () => {
    expect(newGame(A, true).battery).toBe(100)
    expect(newGame(A, false).battery).toBe(82)
  })

  it('drains with time, half as fast in eco mode', () => {
    expect(tick(g, 100).battery).toBeCloseTo(90)
    expect(tick(toggleEco(g), 100).battery).toBeCloseTo(95)
  })

  it('ends the night when the battery is empty, never going below 0', () => {
    expect(tick({ ...g, battery: 5 }, 51)).toMatchObject({ ending: 'vu', battery: 0 })
  })

  it('ends the night at 00:12', () => {
    expect(tick(g, 449).ending).toBeNull()
    expect(tick(g, 450).ending).toBe('vu')
  })

  it('costs nothing without a time limit', () => {
    expect(tick(newGame(A, false), 9999)).toEqual(newGame(A, false))
  })

  it('pays a price only when it is lower than the reserve', () => {
    expect(canAfford({ ...g, battery: 10 }, 10)).toBe(false)
    expect(canAfford({ ...g, battery: 11 }, 10)).toBe(true)
    expect(spend(g, 4).battery).toBe(96)
    const low = { ...withHistory, battery: 10 }
    expect(spend(low, 10)).toBe(low)
    expect(check(low, 'photo', 12)).toBe(low)
    expect(confront(low, 'I2', 'soiree')).toBe(low)
  })

  it('never changes the state it receives', () => {
    const before = structuredClone(withHistory)
    check(withHistory, 'photo', 12)
    hear(withHistory, 'L1')
    confront(withHistory, 'I2', 'soiree')
    confront(withHistory, 'I2', 'quiz')
    leave(withHistory, 'leo', 15)
    tick(withHistory, 10)
    expect(withHistory).toEqual(before)
  })
})

describe('sources and phrases', () => {
  it('opens each source once', () => {
    expect(withHistory).toMatchObject({ battery: 82, sources: ['hist'] })
    expect(check(withHistory, 'hist', 18)).toBe(withHistory)
    expect(canCheck(withHistory, 'hist', 18)).toBe(false)
  })

  it('hears each phrase once', () => {
    expect(g.heard).toEqual(['L2', 'I2'])
    expect(hear(g, 'L2')).toBe(g)
  })
})

describe('eco mode', () => {
  it('only leaves the history available, and the confrontation', () => {
    const eco = toggleEco(g)
    for (const id of ['photo', 'vocal', 'carte'] as const) expect(canCheck(eco, id, costs[id])).toBe(false)
    expect(canCheck(eco, 'hist', 18)).toBe(true)
    expect(canConfront(toggleEco(withHistory), 'I2', 'soiree')).toBe(true)
  })

  it('is free to enter and costs 4 to leave', () => {
    expect(toggleEco(g).battery).toBe(100)
    expect(toggleEco(toggleEco(g))).toMatchObject({ eco: false, battery: 96 })
  })

  it('cannot be left when the exit is not affordable', () => {
    const stuck = toggleEco({ ...g, battery: 4 })
    expect(stuck.eco).toBe(true)
    expect(toggleEco(stuck)).toBe(stuck)
  })

  it('is only a display style without a time limit', () => {
    const eco = toggleEco(free)
    expect(eco.eco).toBe(true)
    for (const id of Object.keys(costs)) expect(canCheck(eco, id, costs[id])).toBe(true)
    expect(toggleEco(eco)).toMatchObject({ eco: false, battery: 82 })
    expect(toggleEco({ ...eco, battery: 1 })).toMatchObject({ eco: false, battery: 1 })
  })
})

describe('confronting', () => {
  it('proves the lie with the fact that contradicts it', () => {
    expect(proven).toMatchObject({ proven: ['I2'], battery: 82 - CONFRONT_COST, closed: ['ines'] })
  })

  const all = (['photo', 'vocal'] as const).reduce((s, id) => check(s, id, 12), hear(hear(withHistory, 'I1'), 'L3'))

  it('proves nothing with any other pair, at the same price, and closes the person all the same', () => {
    for (const [phrase, fact, who] of [
      ['I1', 'selfie', 'ines'], ['L3', 'son', 'leo'], ['L2', 'quiz', 'leo'], ['I1', 'soiree', 'ines'],
    ] as const) {
      expect(confront(all, phrase, fact)).toMatchObject({ proven: [], battery: all.battery - CONFRONT_COST, closed: [who] })
    }
  })

  it('refuses for free a phrase not heard, a fact not found', () => {
    expect(confront(withHistory, 'I1', 'soiree')).toBe(withHistory)
    expect(confront(withHistory, 'I2', 'selfie')).toBe(withHistory)
    for (const id of ['nothing', 'toString']) expect(confront(withHistory, 'I2', id)).toBe(withHistory)
  })

  it('refuses for free a second pair to the same person, whatever the first one brought', () => {
    expect(canConfront(proven, 'I2', 'quiz')).toBe(false)
    expect(confront(proven, 'I2', 'quiz')).toBe(proven)
  })

  it('leaves the other one open, and keeps the proof', () => {
    expect(confront(confront(withHistory, 'L2', 'chargeur'), 'I2', 'soiree')).toMatchObject({ proven: ['I2'], closed: ['leo', 'ines'] })
    expect(confront(proven, 'L2', 'chargeur')).toMatchObject({ proven: ['I2'], closed: ['ines', 'leo'] })
  })

  it('never takes a destination away, nor ends the night', () => {
    const both = confront(confront(withHistory, 'L2', 'chargeur'), 'I2', 'chargeur')
    expect(both).toMatchObject({ closed: ['leo', 'ines'], ending: null })
    expect(canLeave(both)).toBe(true)
    expect(canCheck(both, 'photo', 12)).toBe(true)
  })
})

/** What a night of three contacts asks of the rules: shared subjects, two lies, fewer accusations than people. */
describe('with three contacts', () => {
  const crowd: Episode = {
    ...bus,
    contacts: ['a', 'b', 'c'].map((id) => ({ id, name: id, detail: '' })),
    sources: [{ id: 'app', name: 'app' }],
    facts: { model: { source: 'app', about: ['own', 'told'] }, sign: { source: 'app', about: ['alone'] } },
    points: {
      own: { speaker: 'a', lyingFact: 'model' },
      told: { speaker: 'b', lyingFact: 'model' },
      alone: { speaker: 'c', lyingFact: 'sign', oddFact: 'sign' },
    },
    accusations: 2,
  }
  const night: Night = { right: 'c', lies: ['own', 'told'], odds: ['alone'], versions: { own: 1, told: 1, alone: 1 }, flavour: 0 }
  const opened = (of: Night) => ['own', 'told', 'alone'].reduce(hear,
    rules.check(crowd, ['a', 'b', 'c'].reduce(arrive, rules.newGame(crowd, of, true)), 'app', 10))
  const send = (s: GameState, phrase: string, fact: string) => rules.confront(crowd, s, phrase, fact)

  it('leaves only once the three have written', () => {
    const two = ['a', 'b'].reduce(arrive, rules.newGame(crowd, night, true))
    expect(canLeave(two)).toBe(false)
    expect(canLeave(arrive(two, 'c'))).toBe(true)
  })

  it('needs both lies for a proof, in any order', () => {
    for (const [first, second] of [['own', 'told'], ['told', 'own']]) {
      const one = send(opened(night), first, 'model')
      expect(one.proven).toEqual([first])
      expect(isProven(one)).toBe(false)
      expect(leave(one, 'c', 15).ending).toBe('hasard')
      const both = send(one, second, 'model')
      expect(isProven(both)).toBe(true)
      expect(leave(both, 'c', 15).ending).toBe('rentre')
      expect(leave(both, 'a', 15).ending).toBe('arnaque')
    }
  })

  it('answers for the phrase, not for the fact they share', () => {
    const other: Night = { ...night, right: 'b', lies: ['own', 'alone'], odds: [] }
    expect(rules.answerTo(crowd, other, 'own', 'model')).toBe('dodge')
    expect(rules.answerTo(crowd, other, 'told', 'model')).toBe('agree')
    expect(rules.answerTo(crowd, night, 'alone', 'sign')).toBe('explain')
    expect(rules.answerTo(crowd, night, 'alone', 'model')).toBe('unrelated')
  })

  it('stops at two accusations, though the third person was never accused', () => {
    const spent = send(send(opened(night), 'own', 'model'), 'alone', 'sign')
    expect(spent).toMatchObject({ proven: ['own'], closed: ['a', 'c'] })
    expect(send(spent, 'told', 'model')).toBe(spent)
    expect(canLeave(spent)).toBe(true)
  })
})

describe('leaving', () => {
  it('waits for both contacts', () => {
    expect(canLeave(newGame(A, true))).toBe(false)
    expect(canLeave(arrive(newGame(A, true), 'leo'))).toBe(false)
    expect(canLeave(g)).toBe(true)
  })

  it.each([
    { battery: 15, hasProof: true, ending: 'rentre' },
    { battery: 14.9, hasProof: true, ending: 'eteint' },
    { battery: 15, hasProof: false, ending: 'hasard' },
    { battery: 14.9, hasProof: false, ending: 'vu' },
  ])('goes to the honest one with $battery, proof: $hasProof, ending: $ending', ({ battery, hasProof, ending }) => {
    for (const night of [A, B]) {
      const s = { ...g, night, battery, proven: hasProof ? night.lies : [] }
      expect(leave(s, night.right, 15))
        .toMatchObject({ ending, battery: Math.max(0, battery - 15) })
    }
  })

  it('gets scammed when going to the liar, whatever the battery and the proof', () => {
    for (const battery of [1, 100]) {
      for (const hasProof of [true, false]) {
        expect(leave({ ...g, battery, proven: hasProof ? A.lies : [] }, 'ines', 15).ending).toBe('arnaque')
        expect(leave({ ...g, night: B, battery, proven: hasProof ? B.lies : [] }, 'leo', 15).ending).toBe('arnaque')
      }
    }
  })

  it('remembers where the player went, and nothing when the night ends without them', () => {
    expect(g.went).toBeNull()
    expect(leave(g, 'leo', 15).went).toBe('leo')
    expect(leave({ ...g, battery: 1 }, 'ines', 15).went).toBe('ines')
    expect(tick(g, 450)).toMatchObject({ ending: 'vu', went: null })
  })

  it('freezes the night once it has ended', () => {
    const over = leave(withHistory, 'leo', 15)
    expect(tick(over, 10)).toBe(over)
    expect(arrive(over, 'leo')).toBe(over)
    expect(hear(over, 'L1')).toBe(over)
    expect(spend(over, 5)).toBe(over)
    expect(check(over, 'photo', 12)).toBe(over)
    expect(confront(over, 'I2', 'soiree')).toBe(over)
    expect(toggleEco(over)).toBe(over)
    expect(leave(over, 'ines', 15)).toBe(over)
    expect(canLeave(over)).toBe(false)
  })
})
