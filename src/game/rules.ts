import type { Contact, Ending, Episode, Night, PointId, Source } from '../episodes/types'
import { pointState } from './night'

/** In the contact's words. */
export interface Phrase {
  id: PointId
  text: string
}

export interface Fact {
  id: string
  source: Source
  text: string
}

export type Answer = 'dodge' | 'explain' | 'agree' | 'unrelated'

export interface GameState {
  night: Night
  timed: boolean
  battery: number
  /** Real seconds spent, only counted when timed. */
  elapsed: number
  eco: boolean
  /** Opened so far. */
  sources: Source[]
  heard: PointId[]
  /** The lies confronted with the fact that contradicts them. */
  proven: PointId[]
  /** Who was already accused tonight. They still write, answer questions and wait. */
  closed: Contact[]
  arrived: Record<Contact, boolean>
  /** Where the player left for. Still null at the end when they never left. */
  went: Contact | null
  ending: Ending | null
}

const DRAIN_PER_SECOND = 0.1
const ECO_DRAIN_PER_SECOND = 0.05

export function newGame(episode: Episode, night: Night, timed: boolean): GameState {
  return {
    night,
    timed,
    battery: timed ? episode.batteries.timed : episode.batteries.untimed,
    elapsed: 0,
    eco: false,
    sources: [],
    heard: [],
    proven: [],
    closed: [],
    arrived: Object.fromEntries(episode.contacts.map(({ id }) => [id, false])),
    went: null,
    ending: null,
  }
}

/** Every lie of the night was found. */
export const isProven = ({ night, proven }: GameState): boolean => night.lies.every((lie) => proven.includes(lie))

/** What a contact answers to one of their phrases, faced with a fact. */
export function answerTo({ points, facts }: Episode, night: Night, phrase: PointId, factId: string): Answer {
  const { lyingFact, oddFact } = points[phrase]
  const state = pointState(night, phrase)
  if (state === 'lie' && factId === lyingFact) return 'dodge'
  if (state === 'odd' && factId === oddFact) return 'explain'
  return Object.hasOwn(facts, factId) && facts[factId].about.includes(phrase) ? 'agree' : 'unrelated'
}

export function canAfford(s: GameState, cost: number): boolean {
  return cost < s.battery
}

/** With a time limit, Éco shows text only: no picture, sound, map or notice. */
export function blockedByEco(episode: Episode, s: GameState, source?: Source): boolean {
  return s.timed && s.eco && !episode.sources.some(({ id, textOnly }) => id === source && textOnly)
}

export function canCheck(episode: Episode, s: GameState, source: Source, cost: number): boolean {
  return !s.ending && !s.sources.includes(source) && canAfford(s, cost) && !blockedByEco(episode, s, source)
}

export const hasAccusationLeft = (episode: Episode, s: GameState): boolean => s.closed.length < episode.accusations

/** Sending needs a phrase heard, a fact found, an accusation left, and someone not accused yet. */
export function canConfront(episode: Episode, s: GameState, phrase: PointId, factId: string): boolean {
  const { points, facts, prices } = episode
  return !s.ending
    && hasAccusationLeft(episode, s)
    && s.heard.includes(phrase)
    && !s.closed.includes(points[phrase].speaker)
    && Object.hasOwn(facts, factId) && s.sources.includes(facts[factId].source)
    && canAfford(s, prices.confront)
}

/** Once everyone has written. */
export function canLeave(s: GameState): boolean {
  return !s.ending && Object.values(s.arrived).every(Boolean)
}

export function tick(episode: Episode, s: GameState, seconds: number): GameState {
  if (s.ending || !s.timed) return s
  const drain = s.eco ? ECO_DRAIN_PER_SECOND : DRAIN_PER_SECOND
  const battery = Math.max(0, s.battery - drain * seconds)
  const elapsed = s.elapsed + seconds
  const over = battery === 0 || elapsed >= episode.clock.seconds
  return { ...s, battery, elapsed, ending: over ? 'vu' : null }
}

export function arrive(s: GameState, who: Contact): GameState {
  if (s.ending || s.arrived[who]) return s
  return { ...s, arrived: { ...s.arrived, [who]: true } }
}

export function hear(s: GameState, phrase: PointId): GameState {
  if (s.ending || s.heard.includes(phrase)) return s
  return { ...s, heard: [...s.heard, phrase] }
}

export function spend(s: GameState, cost: number): GameState {
  if (s.ending || !canAfford(s, cost)) return s
  return { ...s, battery: s.battery - cost }
}

export function check(episode: Episode, s: GameState, source: Source, cost: number): GameState {
  if (!canCheck(episode, s, source, cost)) return s
  return { ...spend(s, cost), sources: [...s.sources, source] }
}

/** One accusation per person, whatever it brings. */
export function confront(episode: Episode, s: GameState, phrase: PointId, factId: string): GameState {
  if (!canConfront(episode, s, phrase, factId)) return s
  const isDodged = answerTo(episode, s.night, phrase, factId) === 'dodge'
  return {
    ...spend(s, episode.prices.confront),
    proven: isDodged ? [...s.proven, phrase] : s.proven,
    closed: [...s.closed, episode.points[phrase].speaker],
  }
}

export function toggleEco({ prices }: Episode, s: GameState): GameState {
  if (s.ending) return s
  // Without a time limit, eco is only a display style.
  if (!s.eco || !s.timed) return { ...s, eco: !s.eco }
  if (!canAfford(s, prices.ecoExit)) return s
  return { ...spend(s, prices.ecoExit), eco: false }
}

/** Always allowed below the price: the battery then dies on the way. */
export function leave(s: GameState, to: Contact, cost: number): GameState {
  if (!canLeave(s)) return s
  const lit = s.battery >= cost
  let ending: Ending
  if (to !== s.night.right) ending = 'arnaque'
  else if (isProven(s)) ending = lit ? 'rentre' : 'eteint'
  else ending = lit ? 'hasard' : 'vu'
  return { ...s, battery: Math.max(0, s.battery - cost), went: to, ending }
}
