import { describe, expect, it } from 'vitest'
import { CONFRONT_COST } from '../src/game/rules'
import { Session } from '../src/game/session'
import {
  MATCHERS, MODES, NIGHTS, QUESTIONS, SOURCES, average, careful, carefulPlanner, play, randomTaps, wait,
} from './players'

describe.each(MODES)('simulated players, timed: $timed', ({ timed }) => {
  it.each([true, false])('random taps almost never prove the lie, leaving allowed: %s', (leaves) => {
    expect(play(randomTaps(leaves), timed, 11).proven).toBeLessThan(0.1)
  })

  it('a careful player proves it more often than not, but not always', () => {
    const { proven } = play(careful(0.85), timed, 5)
    expect(proven).toBeGreaterThan(0.5)
    expect(proven).toBeLessThan(0.8)
  })

  it('with a plan, judging proves it more often than trying everything', () => {
    const judging = play(carefulPlanner(['photo', 'vocal', 'hist', 'carte']), timed, 11).proven
    expect(judging).toBeGreaterThan(play(MATCHERS['the same seven pairs, sources in the best order'], timed, 11).proven)
  })

  it('an average player proves it sometimes', () => {
    const { proven } = play(average, timed, 11)
    expect(proven).toBeGreaterThan(0.1)
    expect(proven).toBeLessThan(0.6)
  })
})

describe('buying everything', () => {
  /** The prices as the game asks them: sources, questions that bring a phrase, one pair, the departure. */
  const total = (timed: boolean) => {
    const session = new Session(NIGHTS[0], timed)
    wait(session, 15)
    const wanted = [...SOURCES, ...Object.values(QUESTIONS), 'partir_leo']
    return session.view().options.filter(({ key }) => wanted.includes(key)).reduce((sum, { cost }) => sum + cost, CONFRONT_COST)
  }

  it.each(MODES)('is out of reach, timed: $timed', ({ timed }) => {
    expect(total(timed)).toBe(93 + CONFRONT_COST)
    expect(total(timed)).toBeGreaterThan(new Session(NIGHTS[0], timed).view().state.battery)
  })
})
