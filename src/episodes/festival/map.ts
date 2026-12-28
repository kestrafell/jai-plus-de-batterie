import type { Fact } from '../../game/rules'

export type Ride = 'view' | 'bumps'

/** What the map shows tonight, read from the facts the player was given. */
export interface Plan {
  /** What the stream runs beside, on the other side of the tents. */
  stream: 'orchard' | 'maize'
  /** What people say of the only ride near the stop: in the order of the fact, never which one is right. */
  reviews: { when: string; ride: Ride }[]
}

/** What the map check said, in the words of the story: the drawing knows nothing more than the player. */
export function readPlan(facts: Fact[]): Plan {
  const textOf = (id: string) => facts.find((fact) => fact.id === id)?.text ?? ''
  const [, side] = /entre les tentes et le (verger|maïs)/.exec(textOf('camping')) ?? []
  const reviews = [...textOf('manege').matchAll(/Avis de (l'été dernier|ce soir) : « (.*?) »/g)].map(([, when, words]) => {
    if (words.includes('la vue') === words.includes('dedans')) throw new Error(`The map cannot read the review "${words}"`)
    const ride: Ride = words.includes('la vue') ? 'view' : 'bumps'
    return { when: when === 'ce soir' ? 'Ce soir' : 'L\'été dernier', ride }
  })
  if (!side || reviews.length === 0) throw new Error('The map cannot read its facts')
  return { stream: side === 'verger' ? 'orchard' : 'maize', reviews }
}
