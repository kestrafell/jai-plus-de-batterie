import { pointState } from './night'

/** A: Léo is real. B: Inès is real. */
export type Truth = 'A' | 'B'
export type Contact = 'leo' | 'ines'
/** What a contact says that can be confronted: L for Léo, I for Inès. */
export type PointId = 'L1' | 'L2' | 'L3' | 'I1' | 'I2' | 'I3'
export type Source = 'hist' | 'photo' | 'vocal' | 'carte'
/** How the fact about a phrase stands: it fits, it is strange but true, or it contradicts the phrase. */
export type PointState = 'ok' | 'odd' | 'lie'
export type Ending = 'rentre' | 'eteint' | 'hasard' | 'arnaque' | 'vu'

export interface Night {
  truth: Truth
  /** The only false phrase, said by the liar. */
  lie: PointId
  oddLiar: PointId
  oddHonest: PointId
  /** The wording of each phrase, drawn without looking at the liar. */
  versions: Record<PointId, 1 | 2>
}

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

export type Answer = 'dodge' | 'explain' | 'agree' | 'compare' | 'unrelated'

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
  /** Pairs already sent, as written by pairKey. */
  sent: string[]
  /** The lie was confronted with the fact that contradicts it. */
  proven: boolean
  patience: Record<Contact, number>
  arrived: Record<Contact, boolean>
  ending: Ending | null
}

/** The only prices that do not come from Ink. */
export const ECO_EXIT_COST = 4
export const CONFRONT_COST = 10

const TIMED_BATTERY = 100
const UNTIMED_BATTERY = 75
const DRAIN_PER_SECOND = 0.1
const ECO_DRAIN_PER_SECOND = 0.05
/** 00:12: seven and a half real minutes after 23:47. */
export const NIGHT_SECONDS = 450
const PATIENCE = 2

interface FactInfo {
  source: Source
  /** The phrase it is about, if any. */
  point?: PointId
}

/** Every fact of the story, by its #fact tag. */
export const FACTS: Record<string, FactInfo> = {
  quiz: { source: 'hist' },
  famille: { source: 'hist', point: 'L2' },
  chargeur: { source: 'hist' },
  soiree: { source: 'hist', point: 'I2' },
  guirlande: { source: 'photo' },
  selfie: { source: 'photo', point: 'I1' },
  gobelet: { source: 'photo' },
  duree: { source: 'vocal' },
  son: { source: 'vocal', point: 'L3' },
  eternuement: { source: 'vocal' },
  niveau: { source: 'carte', point: 'L1' },
  position: { source: 'carte', point: 'L1' },
  etoiles: { source: 'carte' },
  arret: { source: 'carte', point: 'I3' },
}

/** For each point, the fact that would contradict its phrase. */
const LYING_FACTS: Record<PointId, string> = {
  L1: 'niveau', L2: 'famille', L3: 'son', I1: 'selfie', I2: 'soiree', I3: 'arret',
}
/** For each point, the fact that would be strange but true. */
const ODD_FACTS: Record<PointId, string> = { ...LYING_FACTS, L1: 'position' }

export function newGame(night: Night, timed: boolean): GameState {
  return {
    night,
    timed,
    battery: timed ? TIMED_BATTERY : UNTIMED_BATTERY,
    elapsed: 0,
    eco: false,
    sources: [],
    heard: [],
    sent: [],
    proven: false,
    patience: { leo: PATIENCE, ines: PATIENCE },
    arrived: { leo: false, ines: false },
    ending: null,
  }
}

export const speakerOf = (point: PointId): Contact => (point.startsWith('L') ? 'leo' : 'ines')

export const pairKey = (phrase: PointId, factId: string): string => `${phrase}+${factId}`

/** The fact that contradicts tonight's lie. */
export const lyingFact = (night: Night): string => LYING_FACTS[night.lie]

/** What a contact answers to one of their phrases, faced with a fact. */
export function answerTo(night: Night, phrase: PointId, factId: string): Answer {
  const contradicts = factId === lyingFact(night)
  if (contradicts && phrase === night.lie) return 'dodge'
  if (contradicts && speakerOf(phrase) === speakerOf(night.lie)) return 'compare'
  if (FACTS[factId]?.point !== phrase) return 'unrelated'
  return pointState(night, phrase) === 'odd' && factId === ODD_FACTS[phrase] ? 'explain' : 'agree'
}

export function canAfford(s: GameState, cost: number): boolean {
  return cost < s.battery
}

/** With a time limit, Éco shows text only: no photo, sound, map or notice. */
export function blockedByEco(s: GameState, source?: Source): boolean {
  return s.timed && s.eco && source !== 'hist'
}

export function canCheck(s: GameState, source: Source, cost: number): boolean {
  return !s.ending && !s.sources.includes(source) && canAfford(s, cost) && !blockedByEco(s, source)
}

/** Sending needs a phrase heard and a fact found, never sent together before. */
export function canConfront(s: GameState, phrase: PointId, factId: string): boolean {
  return !s.ending
    && s.patience[speakerOf(phrase)] > 0
    && s.heard.includes(phrase)
    && Object.hasOwn(FACTS, factId) && s.sources.includes(FACTS[factId].source)
    && !s.sent.includes(pairKey(phrase, factId))
    && canAfford(s, CONFRONT_COST)
}

export function canLeave(s: GameState, to: Contact): boolean {
  return !s.ending && s.arrived.leo && s.arrived.ines && s.patience[to] > 0
}

export function tick(s: GameState, seconds: number): GameState {
  if (s.ending || !s.timed) return s
  const drain = s.eco ? ECO_DRAIN_PER_SECOND : DRAIN_PER_SECOND
  const battery = Math.max(0, s.battery - drain * seconds)
  const elapsed = s.elapsed + seconds
  const over = battery === 0 || elapsed >= NIGHT_SECONDS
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

export function check(s: GameState, source: Source, cost: number): GameState {
  if (!canCheck(s, source, cost)) return s
  return { ...spend(s, cost), sources: [...s.sources, source] }
}

/** Only an unrelated fact costs patience. */
export function confront(s: GameState, phrase: PointId, factId: string): GameState {
  if (!canConfront(s, phrase, factId)) return s
  const answer = answerTo(s.night, phrase, factId)
  const who = speakerOf(phrase)
  const patience = answer === 'unrelated' ? { ...s.patience, [who]: s.patience[who] - 1 } : s.patience
  const alone = patience.leo === 0 && patience.ines === 0
  return {
    ...spend(s, CONFRONT_COST),
    sent: [...s.sent, pairKey(phrase, factId)],
    proven: s.proven || answer === 'dodge',
    patience,
    ending: alone ? 'vu' : null,
  }
}

export function toggleEco(s: GameState): GameState {
  if (s.ending) return s
  // Without a time limit, eco is only a display style.
  if (!s.eco || !s.timed) return { ...s, eco: !s.eco }
  if (!canAfford(s, ECO_EXIT_COST)) return s
  return { ...spend(s, ECO_EXIT_COST), eco: false }
}

/** Always allowed below the price: the battery then dies on the way. */
export function leave(s: GameState, to: Contact, cost: number): GameState {
  if (!canLeave(s, to)) return s
  const honest: Contact = s.night.truth === 'A' ? 'leo' : 'ines'
  const lit = s.battery >= cost
  let ending: Ending
  if (to !== honest) ending = 'arnaque'
  else if (s.proven) ending = lit ? 'rentre' : 'eteint'
  else ending = lit ? 'hasard' : 'vu'
  return { ...s, battery: Math.max(0, s.battery - cost), ending }
}
