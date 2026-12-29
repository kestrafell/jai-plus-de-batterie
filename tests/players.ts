/** The simulated players of the balance tests, on the real Session. They can play any episode. */
import type { Contact, Episode, Night, PointId, Source } from '../src/episodes/types'
import { answerTo, isProven } from '../src/game/rules'
import { Session, type View } from '../src/game/session'
import { Story } from '../src/story/story'

/** The same game, for players that look again and again: a view is copied once per change, not once per look. They must not write in it. */
export class ReadSession extends Session {
  private seen: View | null = null
  view(): View {
    return (this.seen ??= super.view())
  }
  advance(seconds: number): void {
    this.seen = null
    super.advance(seconds)
  }
  act(key: string): void {
    this.seen = null
    super.act(key)
  }
  confront(...sent: Parameters<Session['confront']>): boolean {
    this.seen = null
    return super.confront(...sent)
  }
  toggleEco(): void {
    this.seen = null
    super.toggleEco()
  }
}

export const MODES = [{ timed: true }, { timed: false }]

interface Questions {
  /** The question that brings each phrase. The other phrases come by themselves. */
  byPoint: Partial<Record<PointId, string>>
  /** To whom each question is. */
  to: Record<string, Contact>
  /** When the last phrase that comes by itself has come. */
  lastSeconds: number
}

/** Read from the story once: thousands of games ask for them. */
const asked = new Map<Episode, Questions>()

export function questionsOf(episode: Episode): Questions {
  const questions = asked.get(episode) ?? readQuestions(episode)
  asked.set(episode, questions)
  return questions
}

function readQuestions(episode: Episode): Questions {
  const story = new Story(episode, episode.allNights()[0])
  const byPoint: Questions['byPoint'] = {}
  const to: Questions['to'] = {}
  for (const { id } of episode.contacts) {
    for (const { key, text } of story.options(id)) {
      const phrases = story.choose(id, key).flatMap(({ phrase }) => phrase ?? [])
      for (const phrase of phrases) byPoint[phrase] = key
      // « Attends-moi » asks nothing.
      if (text.endsWith('?')) to[key] = id
    }
  }
  const late = episode.arrivals.filter(({ knot }) => story.play(knot).some(({ phrase }) => phrase))
  return { byPoint, to, lastSeconds: Math.max(0, ...late.map(({ seconds }) => seconds)) }
}

/** Mulberry32: the same games at each run. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

export const pick = <T>(rng: () => number, list: readonly T[]): T => list[Math.floor(rng() * list.length)]

export function shuffled<T>(rng: () => number, list: readonly T[]): T[] {
  return list.map((item) => ({ item, at: rng() })).sort((a, b) => a.at - b.at).map(({ item }) => item)
}

export function wait(session: Session, seconds: number): void {
  for (let i = 0; i < seconds; i++) session.advance(1)
}

export type Player = (session: Session, night: Night, rng: () => number) => void

/** Presses any button, and sends any pair, every five seconds. `leaves`: also the two departures. */
export const randomTaps = (leaves: boolean): Player => (session, _night, rng) => {
  for (let taps = 0; taps < 100; taps++) {
    const view = session.view()
    if (view.state.ending) return
    const taken: (() => void)[] = view.options
      .filter(({ enabled, action }) => enabled && (leaves || action.kind !== 'leave'))
      .map(({ key }) => () => session.act(key))
    for (const { id: to } of session.episode.contacts) {
      if (view.confronting[to].enabled && view.phrases[to].length > 0 && view.facts.length > 0) {
        taken.push(() => void session.confront(to, pick(rng, view.phrases[to]).id, pick(rng, view.facts).id))
      }
    }
    if (taken.length === 0) return
    pick(rng, taken)()
    wait(session, 5)
  }
}

/**
 * What a player does with the pairs in front of them. Adds to `unmasked` whoever they caught lying,
 * and stops once only one person is left.
 */
type Judge = (session: Session, night: Night, rng: () => number, read: (thinking: number) => void, unmasked: Contact[]) => void

/** Each of the others lies: the last one left is there. */
const isSure = ({ episode }: Session, unmasked: Contact[]) => unmasked.length === episode.contacts.length - 1

interface Step { source: Source; questions: string[] }

interface Method {
  /** Characters read per second. */
  reading: number
  makeJudge: () => Judge
  steps: (episode: Episode, rng: () => number) => Step[]
  /** Keeps enough for the departure when opening a source. A question only keeps enough for a pair. */
  keepsDeparture: boolean
  /** Knows which source and question are about whom, and which phrases come late. */
  planned: boolean
}

/** Sources in any order, and two questions after each. */
function improvised(episode: Episode, rng: () => number): Step[] {
  // Real questions, in the words of the player: nothing says yet which ones will matter.
  const questions = shuffled(rng, Object.keys(questionsOf(episode).to))
  return shuffled(rng, episode.sources).map(({ id }) => ({ source: id, questions: questions.splice(0, 2) }))
}

const pointsOf = ({ facts }: Episode, source: Source): PointId[] =>
  Object.values(facts).filter((fact) => fact.source === source).flatMap(({ about }) => about)

/** Sources in this order, each with the questions it can answer. */
export const planOf = (order: Source[]) => (episode: Episode): Step[] => order.map((source) => {
  const { byPoint } = questionsOf(episode)
  const useful = pointsOf(episode, source)
  return { source, questions: Object.keys(episode.points).flatMap((point) => (useful.includes(point) && byPoint[point]) || []) }
})

/**
 * Reads everything, opens sources, asks, then judges what is on screen.
 * Leaves for someone they have not caught lying: the right one when they caught all the others.
 */
const player = ({ reading, makeJudge, steps, keepsDeparture, planned }: Method): Player => (session, night, rng) => {
  const { episode } = session
  const { confront } = episode.prices
  const { to: askedTo, lastSeconds } = questionsOf(episode)
  const speakerOf = (point: PointId) => episode.points[point].speaker
  const judge = makeJudge()
  const unmasked: Contact[] = []
  const view = () => session.view()
  let known = 0
  const read = (thinking: number) => {
    const { threads, map } = view()
    const total = [...Object.values(threads).flat(), ...map].reduce((sum, { text }) => sum + text.length, 0)
    wait(session, thinking + (total - known) / reading)
    known = total
  }
  /** Buys it if enough is left afterwards. */
  const buy = (key: string, left: number) => {
    const { options, state } = view()
    const offer = options.find((option) => option.key === key)
    if (!offer?.enabled || state.battery <= offer.cost + left) return
    session.act(key)
    read(5)
  }
  /** Nothing more to get from someone closed. */
  const useless = (who: Contact[]) => planned && who.every((contact) => view().state.closed.includes(contact))

  read(15)
  const departure = Math.max(0, ...view().options.filter(({ action }) => action.kind === 'leave').map(({ cost }) => cost))
  for (const { source, questions } of steps(episode, rng)) {
    if (useless(pointsOf(episode, source).map(speakerOf))) continue
    buy(source, keepsDeparture ? Math.max(departure, confront) : confront)
    for (const question of questions) if (!useless([askedTo[question]])) buy(question, confront)
    judge(session, night, rng, read, unmasked)
    if (isSure(session, unmasked)) break
  }
  if (!isSure(session, unmasked)) {
    // For a phrase that comes late, unless its source has already brought it.
    const late = Object.keys(episode.points).filter((point) => !questionsOf(episode).byPoint[point])
    if (planned) while (timeLeft(session, lastSeconds + 1) && !late.every((point) => view().state.heard.includes(point))) wait(session, 1)
    else wait(session, 20)
    judge(session, night, rng, read, unmasked)
  }
  const left = pick(rng, episode.contacts.filter(({ id }) => !unmasked.includes(id))).id
  const leave = view().options.find(({ action }) => action.kind === 'leave' && action.to === left)
  if (leave) session.act(leave.key)
}

function timeLeft(session: Session, until: number): boolean {
  const { timed, ending, elapsed } = session.view().state
  return timed && !ending && elapsed < until
}

/** Every pair on screen, the oldest first. */
function pairsOf({ phrases, facts }: View): [PointId, string][] {
  return Object.values(phrases).flat().flatMap(({ id }) => facts.map((fact): [PointId, string] => [id, fact.id]))
}

interface Skill {
  /** Chance of seeing the contradiction when both elements are on screen. */
  notices: number
  /** Chance of taking an odd detail for the lie. */
  fooled: number
}

/** Now and then, sends any pair, or takes a dodge for an ordinary answer. */
export const SLIP = 0.05

/** Sends what seems to clash. The test knows the answer, the player only suspects it. */
const attentive = ({ notices, fooled }: Skill) => (): Judge => {
  const judged = new Set<string>()
  return (session, night, rng, read, unmasked) => {
    const { episode } = session
    const send = ([phrase, fact]: [PointId, string]) => {
      const { speaker } = episode.points[phrase]
      wait(session, 10)
      const sent = session.confront(speaker, phrase, fact)
      read(5)
      if (sent && answerTo(episode, night, phrase, fact) === 'dodge' && rng() >= SLIP) unmasked.push(speaker)
    }
    const pairs = pairsOf(session.view())
    if (pairs.length > 0 && rng() < SLIP) send(pick(rng, pairs))
    for (const pair of pairs) {
      if (isSure(session, unmasked)) return
      const key = pair.join('+')
      if (judged.has(key) || session.view().state.closed.includes(episode.points[pair[0]].speaker)) continue
      judged.add(key)
      const answer = answerTo(episode, night, ...pair)
      const seems = answer === 'dodge' ? notices : answer === 'explain' ? fooled : 0
      if (rng() < seems) send(pair)
    }
  }
}

/** Never judges: sends every pair on the same subject, but for those it ignores, and always recognises the dodge. */
export const matching = (ignores: (phrase: PointId, fact: string) => boolean = () => false) => (): Judge =>
  (session, night, _rng, read, unmasked) => {
    const { episode } = session
    for (const [phrase, fact] of pairsOf(session.view())) {
      if (isSure(session, unmasked)) return
      const { speaker } = episode.points[phrase]
      if (!episode.facts[fact].about.includes(phrase) || ignores(phrase, fact)) continue
      if (!session.confront(speaker, phrase, fact)) continue
      read(3)
      if (answerTo(episode, night, phrase, fact) === 'dodge') unmasked.push(speaker)
    }
  }

export const improviser = (reading: number, makeJudge: () => Judge) =>
  player({ reading, makeJudge, steps: improvised, keepsDeparture: true, planned: false })

export const careful = (notices: number) => improviser(15, attentive({ notices, fooled: 0.2 }))
export const average = improviser(10, attentive({ notices: 0.5, fooled: 0.3 }))
/** Careful, and knows by now which question goes with which source. */
export const carefulPlanner = (order: Source[]) =>
  player({ reading: 15, makeJudge: attentive({ notices: 0.85, fooled: 0.2 }), steps: planOf(order), keepsDeparture: true, planned: true })

/** Never judges either, but plays in the best order and only keeps enough to send a pair. */
export const matchingPlanner = (order: Source[], ignores?: (phrase: PointId, fact: string) => boolean) =>
  player({ reading: 15, makeJudge: matching(ignores), steps: planOf(order), keepsDeparture: false, planned: true })

/**
 * One night in `step`, which shares no factor with the way nights are listed. Same draws at each run.
 * Each night counts as much as it comes in the real draw.
 */
export function play(episode: Episode, simulated: Player, timed: boolean, step: number) {
  const nights = episode.allNights()
  let proven = 0
  let home = 0
  let both = 0
  let seen = 0
  let games = 0
  for (let i = 0; i < nights.length; i += step) {
    const { weight } = nights[i]
    const session = new ReadSession(episode, nights[i], timed)
    simulated(session, nights[i], seeded(i + 1))
    const { state } = session.view()
    games += weight
    if (isProven(state)) proven += weight
    if (state.ending === 'vu') seen += weight
    if (['rentre', 'eteint', 'hasard'].includes(state.ending ?? '')) home += weight
    if (['rentre', 'eteint'].includes(state.ending ?? '')) both += weight
  }
  return { proven: proven / games, home: home / games, both: both / games, seen: seen / games }
}
