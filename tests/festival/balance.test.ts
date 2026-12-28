import { describe, expect, it } from 'vitest'
import { festival } from '../../src/episodes/festival'
import { Session } from '../../src/game/session'
import { MODES, average, careful, play, questionsOf, randomTaps, wait } from '../players'
import { disputeCeiling, disputeFirst, disputePlayer, matcher } from './players'

/** 7 pairs of lies in 27: what someone gets who compares the witnesses perfectly and judges no fact. */
const DISPUTE_LIMIT = 0.26
/** The simulated games are a sample: this much above the count of all nights is chance. */
const CHANCE = 0.03

describe('someone who never judges a fact', () => {
  it('finds both lies in 26 % of the nights at most, by the count', () => {
    expect(disputeCeiling()).toBeCloseTo(7 / 27)
    expect(disputeCeiling()).toBeLessThanOrEqual(DISPUTE_LIMIT)
  })

  it.each(MODES)('does no better in the game by comparing witnesses, timed: $timed', ({ timed }) => {
    expect(play(festival, disputePlayer, timed, 37).both).toBeLessThanOrEqual(DISPUTE_LIMIT + CHANCE)
  })

  it.each(MODES)('almost never succeeds by sending each phrase with its fact, nor at random, timed: $timed', ({ timed }) => {
    expect(play(festival, matcher(['plan', 'app', 'billet', 'video']), timed, 97).both).toBeLessThan(0.1)
    expect(play(festival, randomTaps(false), timed, 197).proven).toBeLessThan(0.05)
  })
})

describe('someone who judges', () => {
  it.each(MODES)('carefully proves a third to a half of the nights and is seldom « Vu », timed: $timed', ({ timed }) => {
    const { proven, seen } = play(festival, careful(0.85), timed, 37)
    expect(seen).toBeLessThanOrEqual(0.15)
    expect(proven).toBeGreaterThanOrEqual(0.35 - CHANCE)
    expect(proven).toBeLessThanOrEqual(0.55 + CHANCE)
  })

  it.each(MODES)('and opens the disputed sources first proves about half of the nights, timed: $timed', ({ timed }) => {
    const { proven, home } = play(festival, disputeFirst, timed, 37)
    expect(proven).toBeGreaterThanOrEqual(0.42)
    expect(proven).toBeLessThanOrEqual(0.6)
    expect(home).toBeGreaterThanOrEqual(0.62)
    expect(home).toBeLessThanOrEqual(0.8)
  })

  it('and reads slowly still gets home one night in five, with the time limit', () => {
    expect(play(festival, average, true, 59).home).toBeGreaterThanOrEqual(0.2)
  })
})

describe('buying everything', () => {
  it('and sending both accusations is out of reach without a time limit, and with one once the texts are read', () => {
    const session = new Session(festival, festival.allNights()[0], true)
    wait(session, 20)
    const wanted = [...festival.sources.map(({ id }) => id), ...Object.values(questionsOf(festival).byPoint), 'partir_zoe']
    const total = session.view().options.filter(({ key }) => wanted.includes(key))
      .reduce((sum, { cost }) => sum + cost, festival.accusations * festival.prices.confront)
    expect(total).toBe(78)
    expect(total).toBeGreaterThan(festival.batteries.untimed)
    // Five minutes, what the careful player takes.
    expect(total + 300 * 0.1).toBeGreaterThan(festival.batteries.timed)
  })
})
