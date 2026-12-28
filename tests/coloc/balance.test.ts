import { describe, expect, it } from 'vitest'
import { coloc } from '../../src/episodes/coloc'
import { MODES, play, randomTaps } from '../players'
import { average, blindSender, careful, lastAnnounced, usualGap } from './players'

/** The simulated games are a sample: this much around the figure of all nights is chance. */
const CHANCE = 0.04

describe('someone who never does a sum', () => {
  it.each(MODES)('finds the phone and the key in a quarter of the nights at most, timed: $timed', ({ timed }) => {
    for (const player of [randomTaps(true), lastAnnounced, blindSender]) expect(play(coloc, player, timed, 101).both).toBeLessThanOrEqual(0.25)
  })

  it('gets home two times in five by trusting the last hour', () => {
    expect(play(coloc, lastAnnounced, false, 101).home).toBeCloseTo(0.4, 1)
  })
})

describe('someone who only looks at the time from the start of an event to the hour announced', () => {
  it('does about as well as the careful one at best, even with the best limits', () => {
    for (const [least, most] of [[75, 185], [85, 165], [85, 185], [95, 185]]) {
      expect(play(coloc, usualGap(least, most), false, 41).both, `${least} ${most}`).toBeLessThanOrEqual(0.55)
    }
  })
})

describe('someone who does the sums', () => {
  it.each(MODES)('carefully finds both in 40 to 55 % of the nights and is seldom « Vu », timed: $timed', ({ timed }) => {
    const { both, seen } = play(coloc, careful(0.85), timed, 41)
    expect(both).toBeGreaterThanOrEqual(0.4 - CHANCE)
    expect(both).toBeLessThanOrEqual(0.55 + CHANCE)
    expect(seen).toBeLessThanOrEqual(0.15)
  })

  it('and reads slowly still gets home one night in four, with the time limit', () => {
    expect(play(coloc, average, true, 41).home).toBeGreaterThanOrEqual(0.25)
  })
})
