import { describe, expect, it } from 'vitest'
import {
  CONFRONT_COST, arrive, canAfford, canCheck, canConfront, canLeave, check, confront, hear, leave, newGame, spend, tick, toggleEco,
  type GameState, type Night, type Source,
} from '../src/game/rules'

const versions = { L1: 1, L2: 1, L3: 1, I1: 1, I2: 1, I3: 1 } as const
/** Inès lies about where they met, her photo is odd. Léo's position is odd. */
const A: Night = { truth: 'A', lie: 'I2', oddLiar: 'I1', oddHonest: 'L1', versions }
const B: Night = { truth: 'B', lie: 'L2', oddLiar: 'L1', oddHonest: 'I1', versions }
const costs: Record<Source, number> = { hist: 18, photo: 12, vocal: 12, carte: 20 }

const ready = (s: GameState) => hear(hear(arrive(arrive(s, 'leo'), 'ines'), 'L2'), 'I2')
const g = ready(newGame(A, true))
const free = ready(newGame(A, false))
const withHistory = check(g, 'hist', 18)
const proven = confront(withHistory, 'I2', 'soiree')

describe('battery and time', () => {
  it('starts at 100 with a time limit and 75 without', () => {
    expect(newGame(A, true).battery).toBe(100)
    expect(newGame(A, false).battery).toBe(75)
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
    for (const id of Object.keys(costs) as Source[]) expect(canCheck(eco, id, costs[id])).toBe(true)
    expect(toggleEco(eco)).toMatchObject({ eco: false, battery: 75 })
    expect(toggleEco({ ...eco, battery: 1 })).toMatchObject({ eco: false, battery: 1 })
  })
})

describe('confronting', () => {
  it('proves the lie with the fact that contradicts it', () => {
    expect(proven).toMatchObject({ proven: true, battery: 82 - CONFRONT_COST, sent: ['I2+soiree'], patience: { leo: 2, ines: 2 } })
  })

  const all = (['photo', 'vocal'] as const).reduce((s, id) => check(s, id, 12), hear(hear(withHistory, 'I1'), 'L3'))

  it('costs battery only for an odd detail, which the contact can explain', () => {
    expect(confront(all, 'I1', 'selfie')).toMatchObject({
      proven: false, battery: all.battery - CONFRONT_COST, patience: { leo: 2, ines: 2 },
    })
  })

  it('costs patience too when the phrase was true, or the fact is about something else', () => {
    for (const [phrase, fact, patience] of [
      ['L3', 'son', { leo: 1, ines: 2 }], ['L2', 'quiz', { leo: 1, ines: 2 }], ['I1', 'soiree', { leo: 2, ines: 1 }],
    ] as const) {
      expect(confront(all, phrase, fact)).toMatchObject({ proven: false, battery: all.battery - CONFRONT_COST, patience })
    }
  })

  it('refuses for free a pair already sent, a phrase not heard, a fact not found', () => {
    expect(confront(proven, 'I2', 'soiree')).toBe(proven)
    expect(confront(withHistory, 'I1', 'soiree')).toBe(withHistory)
    expect(confront(withHistory, 'I2', 'selfie')).toBe(withHistory)
    for (const id of ['nothing', 'toString']) expect(confront(withHistory, 'I2', id)).toBe(withHistory)
  })

  it('keeps the proof after a mistake', () => {
    expect(confront(proven, 'I2', 'quiz')).toMatchObject({ proven: true, patience: { leo: 2, ines: 1 } })
  })

  const wrong = (s: GameState, phrase: 'L2' | 'I2', ...facts: string[]) => facts.reduce((acc, id) => confront(acc, phrase, id), s)
  const noLeo = wrong(withHistory, 'L2', 'famille', 'chargeur')

  it('removes a contact, and their destination, after two false accusations', () => {
    expect(wrong(withHistory, 'L2', 'quiz').patience.leo).toBe(1)
    expect(noLeo).toMatchObject({ patience: { leo: 0, ines: 2 }, battery: 82 - 2 * CONFRONT_COST, ending: null })
    expect(canLeave(noLeo, 'leo')).toBe(false)
    expect(canLeave(noLeo, 'ines')).toBe(true)
    expect(confront(noLeo, 'L2', 'quiz')).toBe(noLeo)
  })

  it.each([true, false])('ends the night when both are gone, timed: %s', (timed) => {
    const start = check(timed ? g : free, 'hist', 18)
    expect(wrong(wrong(start, 'L2', 'quiz', 'chargeur'), 'I2', 'quiz', 'chargeur').ending).toBe('vu')
  })
})

describe('leaving', () => {
  it('waits for both contacts', () => {
    expect(canLeave(newGame(A, true), 'leo')).toBe(false)
    expect(canLeave(arrive(newGame(A, true), 'leo'), 'leo')).toBe(false)
    expect(canLeave(g, 'leo')).toBe(true)
  })

  it.each([
    { battery: 15, isProven: true, ending: 'rentre' },
    { battery: 14.9, isProven: true, ending: 'eteint' },
    { battery: 15, isProven: false, ending: 'hasard' },
    { battery: 14.9, isProven: false, ending: 'vu' },
  ])('goes to the honest one with $battery, proof: $isProven, ending: $ending', ({ battery, isProven, ending }) => {
    for (const night of [A, B]) {
      const s = { ...g, night, battery, proven: isProven }
      expect(leave(s, night.truth === 'A' ? 'leo' : 'ines', 15))
        .toMatchObject({ ending, battery: Math.max(0, battery - 15) })
    }
  })

  it('gets scammed when going to the liar, whatever the battery and the proof', () => {
    for (const battery of [1, 100]) {
      for (const isProven of [true, false]) {
        expect(leave({ ...g, battery, proven: isProven }, 'ines', 15).ending).toBe('arnaque')
        expect(leave({ ...g, night: B, battery, proven: isProven }, 'leo', 15).ending).toBe('arnaque')
      }
    }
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
    expect(canLeave(over, 'leo')).toBe(false)
  })
})
