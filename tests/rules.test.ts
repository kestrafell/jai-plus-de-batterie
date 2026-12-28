import { describe, expect, it } from 'vitest'
import {
  accuse, arrive, canAfford, canCheck, canLeave, check, leave, newGame, pointsTo,
  proof, spend, tick, toggleEco,
  type CheckId, type GameState, type Night,
} from '../src/game/rules'

const A: Night = { truth: 'A', wrong: 'hist' }
const B: Night = { truth: 'B', wrong: 'hist' }
const costs: Record<CheckId, number> = { hist: 3, photo: 8, vocal: 10, carte: 15, appel: 20 }

const withBoth = (s: GameState) => arrive(arrive(s, 'leo'), 'ines')
const g = withBoth(newGame(A, true))
const free = withBoth(newGame(A, false))
const run = (s: GameState, ...ids: CheckId[]) => ids.reduce((acc, id) => check(acc, id, costs[id]), s)

describe('battery and time', () => {
  it('starts at 100 with a time limit and 60 without', () => {
    expect(newGame(A, true).battery).toBe(100)
    expect(newGame(A, false).battery).toBe(60)
  })

  it('drains with time, more slowly in eco mode', () => {
    expect(tick(g, 100).battery).toBeCloseTo(65)
    expect(tick(toggleEco(g), 100).battery).toBeCloseTo(85)
  })

  it('ends the night when the battery is empty, never going below 0', () => {
    expect(tick(g, 290)).toMatchObject({ ending: 'vu', battery: 0 })
  })

  it('ends the night at 00:12', () => {
    expect(tick(toggleEco(g), 299).ending).toBeNull()
    expect(tick(toggleEco(g), 300).ending).toBe('vu')
  })

  it('costs nothing without a time limit', () => {
    expect(tick(newGame(A, false), 9999)).toEqual(newGame(A, false))
  })

  it('pays a price only when it is lower than the reserve', () => {
    expect(canAfford({ ...g, battery: 10 }, 10)).toBe(false)
    expect(canAfford({ ...g, battery: 11 }, 10)).toBe(true)
    expect(spend(g, 5).battery).toBe(95)
    const low = { ...g, battery: 5 }
    expect(spend(low, 5)).toBe(low)
    expect(check(low, 'photo', 8)).toBe(low)
    expect(accuse(low, 'leo', 5)).toBe(low)
  })

  it('never changes the state it receives', () => {
    const before = structuredClone(g)
    check(g, 'photo', 8)
    accuse(g, 'leo', 5)
    leave(g, 'leo', 20)
    tick(g, 10)
    expect(g).toEqual(before)
  })
})

describe('clues', () => {
  it('points to the truth, except for the wrong clue', () => {
    expect(pointsTo(A, 'hist')).toBe('B')
    expect(pointsTo(A, 'photo')).toBe('A')
    expect(pointsTo(B, 'hist')).toBe('A')
    expect(pointsTo(B, 'photo')).toBe('B')
  })

  it('needs two agreeing clues for a proof', () => {
    expect(proof(run(g, 'photo'))).toBeNull()
    expect(proof(run(g, 'hist', 'photo'))).toBeNull()
    expect(proof(run(g, 'hist', 'photo', 'vocal'))).toBe('A')
  })

  it('allows each check once', () => {
    expect(check(check(g, 'hist', 3), 'hist', 3).battery).toBe(97)
    expect(canCheck(check(g, 'hist', 3), 'hist', 3)).toBe(false)
  })
})

describe('eco mode', () => {
  it('only leaves the history available', () => {
    expect(canCheck(toggleEco(g), 'photo', 8)).toBe(false)
    expect(canCheck(toggleEco(g), 'hist', 3)).toBe(true)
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
    for (const id of Object.keys(costs) as CheckId[]) expect(canCheck(eco, id, costs[id])).toBe(true)
    expect(toggleEco(eco)).toMatchObject({ eco: false, battery: 60 })
    expect(toggleEco({ ...eco, battery: 1 })).toMatchObject({ eco: false, battery: 1 })
  })
})

describe('patience', () => {
  const noLeo = accuse(accuse(g, 'leo', 5), 'leo', 5)

  it('removes a silent contact and their destination', () => {
    expect(noLeo).toMatchObject({ patience: { leo: 0, ines: 2 }, battery: 90, ending: null })
    expect(canLeave(noLeo, 'leo')).toBe(false)
    expect(canLeave(noLeo, 'ines')).toBe(true)
    expect(canCheck(noLeo, 'appel', 20)).toBe(false)
    expect(accuse(noLeo, 'leo', 5)).toBe(noLeo)
  })

  it('ends the night when both are gone, with or without a time limit', () => {
    expect(accuse(accuse(noLeo, 'ines', 5), 'ines', 5).ending).toBe('vu')
    const gone = (['leo', 'leo', 'ines', 'ines'] as const).reduce((s, who) => accuse(s, who, 5), free)
    expect(gone.ending).toBe('vu')
  })
})

describe('leaving', () => {
  it('waits for both contacts', () => {
    expect(canLeave(newGame(A, true), 'leo')).toBe(false)
    expect(canLeave(arrive(newGame(A, true), 'leo'), 'leo')).toBe(false)
    expect(canLeave(g, 'leo')).toBe(true)
  })

  it('gets scammed when going to the liar, whatever the battery', () => {
    expect(leave(g, 'ines', 20).ending).toBe('arnaque')
    expect(leave({ ...g, battery: 1 }, 'ines', 20)).toMatchObject({ ending: 'arnaque', battery: 0, lucky: false })
    expect(leave(withBoth(newGame(B, true)), 'leo', 20).ending).toBe('arnaque')
    expect(leave(withBoth(newGame(B, true)), 'ines', 20).ending).toBe('rentre')
  })

  it('gets home with at least the price of the trip', () => {
    expect(leave(g, 'leo', 20)).toMatchObject({ ending: 'rentre', lucky: true, battery: 80 })
    expect(leave({ ...g, battery: 20 }, 'leo', 20).ending).toBe('rentre')
    expect(leave(run(g, 'photo', 'vocal'), 'leo', 20)).toMatchObject({ ending: 'rentre', lucky: false })
  })

  it('below the price, needs a proof to finish from memory', () => {
    expect(leave({ ...g, battery: 19 }, 'leo', 20)).toMatchObject({ ending: 'vu', battery: 0, lucky: false })
    expect(leave({ ...run(g, 'photo', 'vocal'), battery: 19 }, 'leo', 20))
      .toMatchObject({ ending: 'eteint', battery: 0, lucky: false })
  })

  it('freezes the night once it has ended', () => {
    const over = leave(g, 'leo', 20)
    expect(tick(over, 10)).toBe(over)
    expect(arrive(over, 'leo')).toBe(over)
    expect(spend(over, 5)).toBe(over)
    expect(check(over, 'photo', 8)).toBe(over)
    expect(accuse(over, 'leo', 5)).toBe(over)
    expect(toggleEco(over)).toBe(over)
    expect(leave(over, 'ines', 20)).toBe(over)
    expect(canCheck(over, 'photo', 8)).toBe(false)
    expect(canLeave(over, 'leo')).toBe(false)
  })
})
