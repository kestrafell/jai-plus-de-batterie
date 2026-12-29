/** What can be worked out from what is on screen, by someone who reads everything right and knows every night of the list. */
import { surprise } from '../../src/episodes/surprise'
import { against } from '../../src/episodes/surprise/nights'
import type { ExcuseId, Night, Source } from '../../src/episodes/types'

const QUESTIONS = surprise.ask!.questions

interface Known { truth: ExcuseId[]; refusals: Record<ExcuseId, string>; values: Record<string, string> }

const known = (night: Night): Known => ({
  truth: QUESTIONS.map(({ id }) => night.truth![id]),
  // Inès quotes the facts themselves, not only where they come from.
  refusals: Object.fromEntries(Object.entries(against(night)).map(([excuse, facts]) =>
    [excuse, facts.map((fact) => `${fact} ${night.values![fact]}`).join()])),
  values: night.values!,
})

export function groups<T>(list: readonly T[], keyOf: (item: T) => string): T[][] {
  const found = new Map<string, T[]>()
  for (const item of list) {
    const key = keyOf(item)
    const group = found.get(key)
    if (group) group.push(item)
    else found.set(key, [item])
  }
  return [...found.values()]
}

/** In how many of these nights the best answers go through, when all of them look the same so far. */
function won(nights: Known[], question: number, slipsLeft: number): number {
  if (question === QUESTIONS.length) return nights.length
  return Math.max(0, ...QUESTIONS[question].excuses.map((excuse) => {
    const holds = nights.filter(({ truth }) => truth[question] === excuse)
    if (holds.length === 0) return 0
    const refused = slipsLeft > 0 ? nights.filter(({ truth }) => truth[question] !== excuse) : []
    // Inès shows the fact: it tells the nights apart, and the same question stands.
    return won(holds, question + 1, slipsLeft)
      + groups(refused, ({ refusals }) => refusals[excuse] ?? '').reduce((sum, group) => sum + won(group, question, slipsLeft - 1), 0)
  }))
}

/** The best chance of answering the three questions with this many slips at most, from what `seen` tells of a night. */
export function bestChance(nights: readonly Night[], seen: (values: Record<string, string>) => string, slipsLeft = 0): number {
  const list = nights.map(known)
  return groups(list, ({ values }) => seen(values)).reduce((sum, group) => sum + won(group, 0, slipsLeft), 0) / list.length
}

/** All that these sources show. */
export const shownBy = (sources: readonly Source[]) => {
  const ids = Object.keys(surprise.facts).filter((id) => sources.includes(surprise.facts[id].source))
  return (values: Record<string, string>) => ids.map((id) => values[id]).join()
}
