/** The simulated players of the balance tests, on the real Session. */
import { allNights } from '../src/game/night'
import {
  CONFRONT_COST, FACTS, answerTo, pairKey, speakerOf,
  type Contact, type Night, type PointId, type Source,
} from '../src/game/rules'
import { Session, type View } from '../src/game/session'

export const MODES = [{ timed: true }, { timed: false }]
export const NIGHTS = allNights()
export const SOURCES: Source[] = ['hist', 'photo', 'vocal', 'carte']
/** The question that brings each phrase. The two others come by themselves. */
export const QUESTIONS: Partial<Record<PointId, string>> = { L1: 'leo_ou', L3: 'leo_quand', I2: 'ines_ou', I3: 'ines_arret' }

const honest = (night: Night): Contact => (night.truth === 'A' ? 'leo' : 'ines')

/** Mulberry32: the same games at each run. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

const pick = <T>(rng: () => number, list: readonly T[]): T => list[Math.floor(rng() * list.length)]

function shuffled<T>(rng: () => number, list: readonly T[]): T[] {
  return list.map((item) => ({ item, at: rng() })).sort((a, b) => a.at - b.at).map(({ item }) => item)
}

export function wait(session: Session, seconds: number): void {
  for (let i = 0; i < seconds; i++) session.advance(1)
}

type Player = (session: Session, night: Night, rng: () => number) => void

/** Presses any button, and sends any pair, every five seconds. `leaves`: also the two departures. */
export const randomTaps = (leaves: boolean): Player => (session, _night, rng) => {
  for (let taps = 0; taps < 100; taps++) {
    const view = session.view()
    if (view.state.ending) return
    const taken: (() => void)[] = view.options
      .filter(({ enabled, action }) => enabled && (leaves || action.kind !== 'leave'))
      .map(({ key }) => () => session.act(key))
    for (const to of ['leo', 'ines'] as const) {
      if (view.confronting[to].enabled && view.phrases[to].length > 0 && view.facts.length > 0) {
        taken.push(() => void session.confront(to, pick(rng, view.phrases[to]).id, pick(rng, view.facts).id))
      }
    }
    if (taken.length === 0) return
    pick(rng, taken)()
    wait(session, 5)
  }
}

/** What a player does with the pairs in front of them. Tells whether they are now sure of the lie. */
type Judge = (session: Session, night: Night, rng: () => number, read: (thinking: number) => void) => boolean

/** The price of the departure, kept when opening a source. A question only keeps enough for a pair. */
const KEPT = Math.max(15, CONFRONT_COST)
/** Real questions, in the words of the player: nothing says yet which ones will matter. */
const ASKED = [...Object.values(QUESTIONS), 'ines_numero']

interface Step { source: Source; questions: string[] }

interface Method {
  /** Characters read per second. */
  reading: number
  makeJudge: () => Judge
  steps: (rng: () => number) => Step[]
  /** Battery kept when opening a source. */
  kept: number
  /** Knows which source and question are about whom, and which phrases come late. */
  planned: boolean
}

/** Sources in any order, and two questions after each. */
function improvised(rng: () => number): Step[] {
  const questions = shuffled(rng, ASKED)
  return shuffled(rng, SOURCES).map((source) => ({ source, questions: questions.splice(0, 2) }))
}

const speakersOf = (source: Source): Contact[] =>
  Object.values(FACTS).filter((fact) => fact.source === source).flatMap(({ about }) => about.map(speakerOf))

/** Sources in this order, each with the questions it can answer. */
export const planOf = (order: Source[]) => (): Step[] => order.map((source) => ({
  source,
  questions: Object.keys(QUESTIONS).flatMap((point) =>
    Object.values(FACTS).some((fact) => fact.source === source && fact.about.includes(point as PointId))
      ? QUESTIONS[point as PointId]! : []),
}))

/**
 * Reads everything, opens sources, asks, then judges what is on screen.
 * Sure of the lie, leaves for the other one. Otherwise, leaves for one of the two.
 */
const player = ({ reading, makeJudge, steps, kept, planned }: Method): Player => (session, night, rng) => {
  const judge = makeJudge()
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
  let sure = false
  for (const { source, questions } of steps(rng)) {
    if (useless(speakersOf(source))) continue
    buy(source, kept)
    for (const question of questions) {
      if (!useless([question.startsWith('leo') ? 'leo' : 'ines'])) buy(question, CONFRONT_COST)
    }
    sure = judge(session, night, rng, read)
    if (sure) break
  }
  if (!sure) {
    // For a phrase that comes late.
    if (planned) while (timeLeft(session, 121)) wait(session, 1)
    else wait(session, 20)
    sure = judge(session, night, rng, read)
  }
  session.act(`partir_${sure ? honest(night) : pick(rng, ['leo', 'ines'])}`)
}

function timeLeft(session: Session, until: number): boolean {
  const { timed, ending, elapsed } = session.view().state
  return timed && !ending && elapsed < until
}

/** Every pair on screen, the oldest first. */
function pairsOf({ phrases, facts }: View): [PointId, string][] {
  return [...phrases.leo, ...phrases.ines].flatMap(({ id }) => facts.map((fact): [PointId, string] => [id, fact.id]))
}

interface Skill {
  /** Chance of seeing the contradiction when both elements are on screen. */
  notices: number
  /** Chance of taking an odd detail for the lie. */
  fooled: number
}

/** Now and then, sends any pair, or takes a dodge for an ordinary answer. */
const SLIP = 0.05

/** Sends what seems to clash. The test knows the answer, the player only suspects it. */
const attentive = ({ notices, fooled }: Skill) => (): Judge => {
  const judged = new Set<string>()
  return (session, night, rng, read) => {
    const send = ([phrase, fact]: [PointId, string]) => {
      wait(session, 10)
      const sent = session.confront(speakerOf(phrase), phrase, fact)
      read(5)
      return sent && answerTo(night, phrase, fact) === 'dodge' && rng() >= SLIP
    }
    const pairs = pairsOf(session.view())
    if (pairs.length > 0 && rng() < SLIP && send(pick(rng, pairs))) return true
    for (const pair of pairs) {
      const key = pairKey(...pair)
      if (judged.has(key) || session.view().state.closed.includes(speakerOf(pair[0]))) continue
      judged.add(key)
      const answer = answerTo(night, ...pair)
      const seems = answer === 'dodge' ? notices : answer === 'explain' ? fooled : 0
      if (rng() < seems && send(pair)) return true
    }
    return false
  }
}

/** Facts that only link two others. */
const LINKS = ['quiz', 'duree', 'rues']

/** Never judges: sends every pair on the same subject, and always recognises the dodge. */
const matching = (ignored: (phrase: PointId, fact: string) => boolean) => (): Judge => (session, night, _rng, read) => {
  for (const [phrase, fact] of pairsOf(session.view())) {
    if (!FACTS[fact].about.includes(phrase)) continue
    if (ignored(phrase, fact)) continue
    if (!session.confront(speakerOf(phrase), phrase, fact)) continue
    read(3)
    if (answerTo(night, phrase, fact) === 'dodge') return true
  }
  return false
}

const improviser = (reading: number, makeJudge: () => Judge) =>
  player({ reading, makeJudge, steps: improvised, kept: KEPT, planned: false })

export const careful = (notices: number) => improviser(15, attentive({ notices, fooled: 0.2 }))
export const average = improviser(10, attentive({ notices: 0.5, fooled: 0.3 }))
/** Careful, and knows by now which question goes with which source. */
export const carefulPlanner = (order: Source[]) =>
  player({ reading: 15, makeJudge: attentive({ notices: 0.85, fooled: 0.2 }), steps: planOf(order), kept: KEPT, planned: true })

const sevenPairs = matching((phrase, fact) => LINKS.includes(fact) || (phrase === 'L3' && fact === 'position'))
/** Never judges either, but plays in the best order and only keeps enough to send a pair. */
export const matchingPlanner = (order: Source[]) =>
  player({ reading: 15, makeJudge: sevenPairs, steps: planOf(order), kept: CONFRONT_COST, planned: true })

/** Three readings of « the same subject », from the widest to the one that already knows how the game is made, then a plan. */
export const MATCHERS = {
  'every pair the game itself calls related': improviser(15, matching(() => false)),
  'all but the facts that only link two others': improviser(15, matching((_phrase, fact) => LINKS.includes(fact))),
  'only the seven pairs that can hold a lie or an odd detail': improviser(15, sevenPairs),
  'the same seven pairs, sources in the best order': matchingPlanner(['hist', 'photo', 'vocal', 'carte']),
}

/** One night in `step`, which shares no factor with the way nights are listed. Same draws at each run. */
export function play(simulated: Player, timed: boolean, step: number) {
  let proven = 0
  let home = 0
  let both = 0
  let games = 0
  for (let i = 0; i < NIGHTS.length; i += step) {
    const session = new Session(NIGHTS[i], timed)
    simulated(session, NIGHTS[i], seeded(i + 1))
    const { state } = session.view()
    games++
    if (state.proven) proven++
    if (['rentre', 'eteint', 'hasard'].includes(state.ending ?? '')) home++
    if (['rentre', 'eteint'].includes(state.ending ?? '')) both++
  }
  return { proven: proven / games, home: home / games, both: both / games }
}

/**
 * Share of the nights where trying every pair, without judging, brings home with a proof. Never above these.
 * The goal is 0.33 everywhere, and the last two miss it: one false accusation per person still lets a pair sent
 * blindly find the lie before the true phrase once in two. No price nor reserve changes that.
 */
export const MATCHER_LIMITS = [
  ['every pair the game itself calls related', 0.25],
  ['all but the facts that only link two others', 0.33],
  ['only the seven pairs that can hold a lie or an odd detail', 0.5],
  ['the same seven pairs, sources in the best order', 0.5],
] as const
