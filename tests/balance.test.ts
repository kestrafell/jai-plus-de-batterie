import { describe, expect, it } from 'vitest'
import { bus } from '../src/episodes/bus'
import { Session } from '../src/game/session'
import { MATCHERS } from './bus-players'
import { MODES, average, careful, carefulPlanner, play, questionsOf, randomTaps, wait } from './players'

const CONFRONT_COST = bus.prices.confront
const NIGHT = bus.allNights()[0]

describe.each(MODES)('simulated players, timed: $timed', ({ timed }) => {
  it.each([true, false])('random taps almost never prove the lie, leaving allowed: %s', (leaves) => {
    expect(play(bus, randomTaps(leaves), timed, 11).proven).toBeLessThan(0.1)
  })

  it('a careful player proves it about once in two', () => {
    const { proven } = play(bus, careful(0.85), timed, 5)
    expect(proven).toBeGreaterThan(0.45)
    expect(proven).toBeLessThan(0.8)
  })

  it('with a plan, judging proves it more often than trying everything', () => {
    const judging = play(bus, carefulPlanner(['photo', 'vocal', 'hist', 'carte']), timed, 11).proven
    expect(judging).toBeGreaterThan(play(bus, MATCHERS['the same seven pairs, sources in the best order'], timed, 11).proven)
  })

  it('an average player proves it sometimes', () => {
    const { proven } = play(bus, average, timed, 11)
    expect(proven).toBeGreaterThan(0.1)
    expect(proven).toBeLessThan(0.6)
  })
})

describe('buying everything', () => {
  /** The prices as the game asks them: sources, questions that bring a phrase, one pair, the departure. */
  const total = (timed: boolean) => {
    const session = new Session(bus, NIGHT, timed)
    wait(session, 15)
    const wanted = [...bus.sources.map(({ id }) => id), ...Object.values(questionsOf(bus).byPoint), 'partir_leo']
    return session.view().options.filter(({ key }) => wanted.includes(key)).reduce((sum, { cost }) => sum + cost, CONFRONT_COST)
  }

  it.each(MODES)('is out of reach, timed: $timed', ({ timed }) => {
    expect(total(timed)).toBe(93 + CONFRONT_COST)
    expect(total(timed)).toBeGreaterThan(new Session(bus, NIGHT, timed).view().state.battery)
  })
})
