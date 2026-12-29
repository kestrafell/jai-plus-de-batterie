import { describe, expect, it } from 'vitest'
import { surprise } from '../../src/episodes/surprise'
import { MODES, play } from '../players'
import { liar } from './players'

// The same games at each run: about 1 000 for the limits, give or take 3 points around the figure of all nights.
const STEP = 101

describe.each(MODES)('the balance, timed: $timed', ({ timed }) => {
  const of = (skill: Parameters<typeof liar>[0], step = STEP * 3) => play(surprise, liar(skill), timed, step)
  const careful = of({}, STEP)

  it('lets the careful one through without a slip in 35 to 55 % of the nights, and with one at most in 65 %', () => {
    expect(careful.both).toBeGreaterThanOrEqual(0.35)
    expect(careful.both).toBeLessThanOrEqual(0.55)
    expect(careful.home).toBeGreaterThanOrEqual(0.65)
    expect(careful.seen).toBeLessThanOrEqual(0.05)
  })

  it('still resists someone who reads almost everything right and never taps the wrong button', () => {
    expect(of({ understands: 0.95, slips: 0 }, STEP).both).toBeLessThanOrEqual(0.8)
  })

  it('makes it worth checking before answering, and more than two sources', () => {
    expect(of({ opens: null }).both).toBeLessThanOrEqual(0.25)
    expect(of({ opens: () => ['capture', 'plan'] }).both).toBeLessThanOrEqual(0.25)
  })

  it('makes the line of the map matter, and the message that nobody sent mislead', () => {
    for (const plan of ['random', 'all'] as const) expect(of({ plan }).both).toBeLessThan(careful.both * 0.75)
    expect(of({ fooled: 1 }).both).toBeLessThan(careful.both)
  })
})

describe('someone who reads slowly', () => {
  it('and gets half of it wrong still keeps the surprise one night in four', () => {
    expect(play(surprise, liar({ reading: 10, understands: 0.5, fooled: 0.3 }), true, STEP * 3).home).toBeGreaterThanOrEqual(0.25)
  })

  it('but well is not beaten by the clock', () => {
    expect(play(surprise, liar({ reading: 8, understands: 0.95 }), true, STEP * 3).seen).toBeLessThanOrEqual(0.05)
  })
})
