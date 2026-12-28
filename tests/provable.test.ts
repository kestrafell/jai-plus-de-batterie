import { describe, expect, it } from 'vitest'
import { FACTS, lyingFact, type Contact, type Night } from '../src/game/rules'
import { Session } from '../src/game/session'
import { MODES, NIGHTS, QUESTIONS, wait } from './players'

// Apart from balance.test.ts so that both run at the same time.
const honest = (night: Night): Contact => (night.truth === 'A' ? 'leo' : 'ines')
const liar = (night: Night): Contact => (night.truth === 'A' ? 'ines' : 'leo')

/** Goes straight to the two elements, then sends them. */
function proveDirectly(session: Session, night: Night): void {
  const factId = lyingFact(night)
  // Inès has written by then.
  wait(session, 15)
  session.act(FACTS[factId].source)
  const question = QUESTIONS[night.lie]
  if (question) session.act(question)
  // Its phrase comes with time, or with the actions before it.
  else if (night.lie === 'I1') session.act('ouvrir_nuit_0')
  for (let i = 0; i < 120 && !session.confront(liar(night), night.lie, factId); i++) session.advance(1)
}

describe.each(MODES)('for someone who knows where to look, timed: $timed', ({ timed }) => {
  it('every lie of the 2 304 nights can be proven, and the way home stays lit', { timeout: 30_000 }, () => {
    const failed = NIGHTS.filter((night) => {
      const session = new Session(night, timed)
      proveDirectly(session, night)
      session.act(`partir_${honest(night)}`)
      return session.view().state.ending !== 'rentre'
    })
    expect(failed).toEqual([])
  })
})
