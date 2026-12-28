import { describe, expect, it } from 'vitest'
import { drawNight } from '../src/game/night'

const seq = (...values: number[]) => {
  let i = 0
  return () => values[i++]
}

describe('drawNight', () => {
  it('draws the truth first, then the wrong clue (thresholds 0.4 / 0.6 / 0.8 / 0.9)', () => {
    expect(drawNight(seq(0.49, 0.39))).toEqual({ truth: 'A', wrong: 'hist' })
    expect(drawNight(seq(0.5, 0.4))).toEqual({ truth: 'B', wrong: 'photo' })
    expect(drawNight(seq(0, 0.6)).wrong).toBe('vocal')
    expect(drawNight(seq(0, 0.8)).wrong).toBe('carte')
    expect(drawNight(seq(0, 0.9)).wrong).toBe('appel')
  })
})
