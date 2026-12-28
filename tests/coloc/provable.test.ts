import { expect, it } from 'vitest'
import { coloc } from '../../src/episodes/coloc'
import type { Night } from '../../src/episodes/types'
import { Session } from '../../src/game/session'
import { MODES, wait } from '../players'

const { points, facts } = coloc

/** Every case, each with one of its sets of odd details, all in turn: they never change which pair is the right one. */
const CASES = coloc.allNights().filter((_, i) => i % 8 === Math.floor(i / 8) % 8)

it.each(MODES)('the phone of the 2 304 cases can be found, and the way home stays lit, timed: $timed', ({ timed }) => {
  const failed = CASES.filter((night: Night) => {
    const session = new Session(coloc, night, timed)
    // Everyone has written by then.
    if (timed) wait(session, 20)
    // The worst: the three sources that date something, before the right one is known.
    for (const source of ['tram', 'cour', 'laverie']) session.act(source)
    const { speaker, lyingFact } = points[night.lies[0]]
    expect(facts[lyingFact].source).toMatch(/tram|cour|laverie/)
    session.confront(speaker, night.lies[0], lyingFact)
    session.act(`partir_${night.right}`)
    return session.view().state.ending !== 'rentre'
  })
  expect(CASES).toHaveLength(2304)
  expect(failed).toEqual([])
})
