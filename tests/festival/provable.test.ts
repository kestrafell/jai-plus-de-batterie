import { expect, it } from 'vitest'
import { festival } from '../../src/episodes/festival'
import type { Night } from '../../src/episodes/types'
import { Session } from '../../src/game/session'
import { MODES, questionsOf, wait } from '../players'

const { points, facts } = festival

/**
 * Every case: who is there, both lies, all the versions. Each with one of its sets of odd details, all in turn:
 * they only change the words of the facts, never which pair is the proof (nights.test.ts).
 */
const cases = new Map<string, Night[]>()
for (const night of festival.allNights()) {
  const key = JSON.stringify([night.right, night.lies, night.versions])
  cases.set(key, [...cases.get(key) ?? [], night])
}
const CASES = [...cases.values()].map((nights, i) => nights[i % nights.length])

it.each(MODES)('both lies of the 1 728 cases can be proven, and the way home stays lit, timed: $timed', ({ timed }) => {
  const { byPoint } = questionsOf(festival)
  const failed = CASES.filter((night) => {
    const session = new Session(festival, night, timed)
    // Everyone has written by then.
    if (timed) wait(session, 20)
    for (const lie of night.lies) {
      const { speaker, lyingFact } = points[lie]
      if (byPoint[lie]) session.act(byPoint[lie])
      session.act(facts[lyingFact].source)
      session.confront(speaker, lie, lyingFact)
    }
    session.act(`partir_${night.right}`)
    return session.view().state.ending !== 'rentre'
  })
  expect(CASES).toHaveLength(1728)
  expect(failed).toEqual([])
})
