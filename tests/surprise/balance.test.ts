import { describe, expect, it } from 'vitest'
import { surprise } from '../../src/episodes/surprise'
import { MODES, play } from '../players'
import { liar } from './players'

/** The simulated games are a sample: this much around the figure of all nights is chance. */
const CHANCE = 0.05
const STEP = 397

describe.each(MODES)('the balance, timed: $timed', ({ timed }) => {
  const of = (skill: Parameters<typeof liar>[0]) => play(surprise, liar(skill), timed, STEP)
  const careful = of({})

  it('lets the careful one through without a slip in 40 to 55 % of the nights, and with one at most in 70 %', () => {
    expect(careful.both).toBeGreaterThanOrEqual(0.4 - CHANCE)
    expect(careful.both).toBeLessThanOrEqual(0.55 + CHANCE)
    expect(careful.home).toBeGreaterThanOrEqual(0.7)
    expect(careful.seen).toBeLessThanOrEqual(0.15)
  })

  it('makes it worth checking before answering', () => {
    expect(of({ opens: null }).both).toBeLessThanOrEqual(0.25)
  })

  it('makes the line of the map matter, and the message that nobody sent mislead', () => {
    for (const plan of ['random', 'all'] as const) expect(of({ plan }).both).toBeLessThan(careful.both * 0.75)
    expect(of({ fooled: 1 }).both).toBeLessThan(careful.both)
  })
})

it('someone who reads slowly and gets half of it wrong still keeps the surprise one night in four', () => {
  expect(play(surprise, liar({ reading: 10, understands: 0.5, fooled: 0.3 }), true, STEP).home).toBeGreaterThanOrEqual(0.25)
})
