import { describe, expect, it } from 'vitest'
import { surprise } from '../../src/episodes/surprise'
import type { Episode } from '../../src/episodes/types'
import { FLAVOURS } from '../../src/game/night'
import { MODES, play } from '../players'
import { liar } from './players'

// The same games at each run: about 1 000 for the limits, give or take 3 points around the figure of all nights, and about
// 170 where the figure is far from its limit.
const STEP = 101

/** The jokes are not of one length: the nights are listed with the first ones, so give each night its own. */
const withJokes = (flavourOf: (i: number) => number): Episode => {
  const nights = surprise.allNights().map((night, i) => ({ ...night, flavour: flavourOf(i) }))
  return { ...surprise, allNights: () => nights }
}
const ANY_JOKES = withJokes((i) => Math.floor(i / STEP) % FLAVOURS)

describe.each(MODES)('the balance, timed: $timed', ({ timed }) => {
  const of = (skill: Parameters<typeof liar>[0], step = STEP * 6) => play(ANY_JOKES, liar(skill), timed, step)
  // The clock changes nothing for these two: the full count once is enough.
  const most = timed ? STEP : STEP * 3
  const careful = of({}, most)

  it('lets the careful one through without a slip in 35 to 55 % of the nights, and with one at most in 65 %', () => {
    expect(careful.both).toBeGreaterThanOrEqual(0.35)
    expect(careful.both).toBeLessThanOrEqual(0.55)
    expect(careful.home).toBeGreaterThanOrEqual(0.65)
    expect(careful.seen).toBeLessThanOrEqual(0.05)
  })

  it('still resists someone who reads almost everything right and never taps the wrong button', () => {
    expect(of({ understands: 0.95, slips: 0 }, most).both).toBeLessThanOrEqual(0.8)
  })

  it('makes it worth checking before answering, and more than two sources', () => {
    expect(of({ opens: null }).both).toBeLessThanOrEqual(0.25)
    expect(of({ opens: () => ['capture', 'plan'] }).both).toBeLessThanOrEqual(0.25)
  })

  it('does not let someone win by matching the words of the map', () => {
    expect(of({ onlyNames: true }).both).toBeLessThan(careful.both * 0.75)
  })

  it('makes the small talk dangerous only for who is short of time or battery, and never for a clean night', () => {
    const chatty = of({ chatty: true })
    const slowChatty = of({ chatty: true, reading: 8 })
    for (const { both } of [chatty, slowChatty]) expect(both).toBeGreaterThanOrEqual(0.35)
    expect(slowChatty.home).toBeLessThan(careful.home - 0.1)
  })

  it('makes the line of the map matter, and the message that nobody sent mislead', () => {
    for (const plan of ['random', 'all'] as const) expect(of({ plan }).both).toBeLessThan(careful.both * 0.75)
    expect(of({ fooled: 1 }).both).toBeLessThan(careful.both)
  })
})

describe('someone who reads slowly', () => {
  it('and gets half of it wrong still keeps the surprise one night in four', () => {
    expect(play(ANY_JOKES, liar({ reading: 10, understands: 0.5, fooled: 0.3 }), true, STEP * 3).home).toBeGreaterThanOrEqual(0.25)
  })

  it.each([0, 1, 2])('but well is not beaten by the clock, with the jokes %s', (flavour) => {
    expect(play(withJokes(() => flavour), liar({ reading: 8 }), true, STEP * 9).seen).toBeLessThanOrEqual(0.02)
  })
})
