import { describe, expect, it } from 'vitest'
import { play } from '../players'
import { ANY_JOKES, STEP, withJokes } from './balance'
import { liar } from './players'

describe('someone who reads slowly', () => {
  it('and gets half of it wrong still keeps the surprise one night in four', () => {
    expect(play(ANY_JOKES, liar({ reading: 10, understands: 0.5, fooled: 0.3 }), true, STEP * 3).home).toBeGreaterThanOrEqual(0.25)
  })

  it.each([0, 1, 2])('but well is not beaten by the clock, with the jokes %s', (flavour) => {
    expect(play(withJokes(() => flavour), liar({ reading: 8 }), true, STEP * 9).seen).toBeLessThanOrEqual(0.02)
  })
})
