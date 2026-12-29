/** The players of night 4: they answer three questions, and check what Inès knows before, after, or never. */
import type { ExcuseId, Night, Source } from '../../src/episodes/types'
import { surprise } from '../../src/episodes/surprise'
import { EXCUSES, LANDMARKS } from '../../src/episodes/surprise/nights'
import type { Session } from '../../src/game/session'
import { Story } from '../../src/story/story'
import { SLIP, pick, shuffled, wait, type Player } from '../players'

export const ANY_NIGHT = 'surprise-bibliotheque.piscine.supermarche-chorale.tele.enfants-pied.bus.velo-enfants.bus-tele.pied-poste.cinema.fontaine-121122-piscine'
const PLACES = EXCUSES.lieu
const SOURCES = surprise.sources.map(({ id }) => id)
const questionOf = (excuse: ExcuseId) => Object.keys(EXCUSES).find((question) => EXCUSES[question].includes(excuse))!

const costs = new Map<object, number>()
/** The price of « Dis-lui de monter ». Read from the story once: thousands of games ask for it. */
export function departureCost(): number {
  const { story } = surprise
  const cost = costs.get(story)
    ?? new Story(surprise, surprise.parseNight(ANY_NIGHT)!).options('actions').find(({ action }) => action.kind === 'leave')!.cost
  costs.set(story, cost)
  return cost
}

/** Which line of the map counts: the one of the place that held, one line at random, or all three together. */
type PlanReading = 'place' | 'random' | 'all'

interface Skill {
  /** Characters read per second. */
  reading: number
  /** Chance of a right reading of a fact. A wrong one shows nothing, or rules out another excuse, one time in two. */
  understands: number
  /** Chance of taking the message that nobody sent for a fact. */
  fooled: number
  /** Chance of tapping any excuse. */
  slips: number
  plan: PlanReading
  /** Takes every noise and way back that the map names for ruled out, without minding the hour or the day. */
  onlyNames: boolean
  /** Buys some small talk after each source, without counting. */
  chatty: boolean
  /** What this player opens before answering, in this order. Null: nothing before the first refusal, then as if careful. */
  opens: ((rng: () => number) => Source[]) | null
}

const CAREFUL: Skill = {
  reading: 15, understands: 0.85, fooled: 0.2, slips: SLIP, plan: 'place', onlyNames: false, chatty: false,
  opens: (rng) => shuffled(rng, SOURCES),
}

/**
 * For each question: opens a source as long as two excuses are left and the way out can still be paid, then gives one of
 * the least contradicted excuses. Knows for sure what Inès has refused.
 */
export const liar = (skill: Partial<Skill> = {}): Player => (session, night, rng) => {
  const { reading, understands, fooled, slips, plan, onlyNames, chatty, opens } = { ...CAREFUL, ...skill }
  const departure = departureCost()
  const view = () => session.view()
  let known = 0
  const read = (thinking: number) => {
    const { threads, map } = view()
    const total = [...Object.values(threads).flat(), ...map].reduce((sum, { text }) => sum + text.length, 0)
    wait(session, thinking + (total - known) / reading)
    known = total
  }
  /** What this player believes each fact rules out: read once. */
  const beliefs = new Map<string, string | null>()
  const understood = (key: string, right: string, among: string[]): string | null => {
    const read = () => {
      if (rng() < understands) return right
      return rng() < 0.5 ? null : pick(rng, among.filter((other) => other !== right))
    }
    if (!beliefs.has(key)) beliefs.set(key, read())
    return beliefs.get(key)!
  }
  /** A landmark is one reading, the place whose door faces it is another. */
  const believed = (fact: string): ExcuseId | null => {
    const value = night.values![fact]
    if (!fact.endsWith('_repere')) return understood(fact, value, EXCUSES[questionOf(value)])
    const landmark = understood(fact, value, LANDMARKS)
    if (!landmark || !view().state.sources.includes('plan')) return null
    return understood(landmark, PLACES.find((place) => night.values![`plan_${place}_porte`] === landmark)!, PLACES)
  }
  const isFooled = rng() < fooled
  const anyPlace = pick(rng, PLACES)
  const linesRead = () => (plan === 'all' ? PLACES : [plan === 'random' ? anyPlace : view().state.answers[0]])

  /** How many times each excuse still open seems contradicted. */
  const doubts = (left: ExcuseId[]): number[] => {
    const facts = view().facts.map(({ id }) => id).filter((id) => {
      const [source, place, about] = id.split('_')
      // The doors only serve with a landmark.
      return source !== 'plan' || (about !== 'porte' && linesRead().includes(place))
    })
    const named = facts.filter((id) => onlyNames && id.startsWith('plan_')).map((id) => night.values![id.replace('plan', 'permis')])
    const ruled = [...facts.map(believed), ...named, ...(isFooled ? [night.values!.jamais] : [])]
    return left.map((excuse) => ruled.filter((one) => one === excuse).length)
  }
  const best = (left: ExcuseId[]) => {
    const seen = doubts(left)
    return left.filter((_, i) => seen[i] === Math.min(...seen))
  }

  read(15)
  const order = [...opens?.(rng) ?? []]
  const spare = shuffled(rng, SOURCES)
  while (!view().state.ending) {
    const left = view().options.flatMap(({ action }) => (action.kind === 'answer' ? action.id : []))
    if (left.length === 0) break
    const queue = opens ? order : view().state.slips.length > 0 ? spare : []
    while (best(left).length > 1 && queue.length > 0) {
      const { options, state } = view()
      const offer = options.find(({ key }) => key === queue[0])
      queue.shift()
      if (!offer?.enabled || state.battery <= offer.cost + departure) continue
      session.act(offer.key)
      read(5)
      const talk = view().options.find(({ action, enabled }) => action.kind === 'reply' && enabled)
      if (chatty && talk) {
        session.act(talk.key)
        read(5)
      }
      if (view().state.ending) return
    }
    wait(session, 5)
    session.act(rng() < slips ? pick(rng, left) : pick(rng, best(left)))
    read(5)
  }
  session.act('monter')
}
