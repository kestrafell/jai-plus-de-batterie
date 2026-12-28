import { describe, expect, it } from 'vitest'
import { bus } from '../src/episodes/bus'
import type { Night } from '../src/episodes/types'
import { Session } from '../src/game/session'
import { MODES, questionsOf, wait } from './players'

// Apart from balance.test.ts so that both run at the same time.
const NIGHTS = bus.allNights()
const QUESTIONS = questionsOf(bus).byPoint

/** Goes straight to the two elements, then sends them. */
function proveDirectly(session: Session, { lies: [lie] }: Night): void {
  const { speaker, lyingFact } = bus.points[lie]
  // Inès has written by then.
  wait(session, 15)
  session.act(bus.facts[lyingFact].source)
  // The two other phrases come with their source.
  if (QUESTIONS[lie]) session.act(QUESTIONS[lie])
  session.confront(speaker, lie, lyingFact)
}

describe.each(MODES)('for someone who knows where to look, timed: $timed', ({ timed }) => {
  it('every lie of the 2 304 nights can be proven, and the way home stays lit', { timeout: 30_000 }, () => {
    const failed = NIGHTS.filter((night) => {
      const session = new Session(bus, night, timed)
      proveDirectly(session, night)
      session.act(`partir_${night.right}`)
      return session.view().state.ending !== 'rentre'
    })
    expect(failed).toEqual([])
  })
})
