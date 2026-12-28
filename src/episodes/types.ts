/** What a night is made of. The engine and the screens know nothing else about it. */
import type { Fact } from '../game/rules'

// Names that each night chooses. They are also the words of its Ink tags and variables.
export type EpisodeId = string
export type Contact = string
/** What a contact says that can be confronted. */
export type PointId = string
export type Source = string
/** A conversation, or the notices of one sender. */
export type ThreadId = string

export type Ending = 'rentre' | 'eteint' | 'hasard' | 'arnaque' | 'vu'

/** One draw of an episode. */
export interface Night {
  /** The only one who is where they say. */
  right: Contact
  /** The false phrases: one for each of the others. */
  lies: PointId[]
  /** The true phrases whose fact looks strange. */
  odds: PointId[]
  /** The wording of each phrase, drawn without looking at who lies. */
  versions: Record<PointId, 1 | 2>
  /** Which jokes: 0, 1 or 2. Drawn without looking at the rest, and changes nothing else. */
  flavour: number
}

/** A night of the full list, with how likely it is compared with the others. */
export interface WeightedNight extends Night {
  weight: number
}

export interface ContactInfo {
  id: Contact
  name: string
  /** Beside the name, such as « numéro inconnu ». */
  detail: string
}

export interface SourceInfo {
  id: Source
  /** Above its facts, on the accusation screen. */
  name: string
  /** The conversation that offers it and receives what it says. Absent for the map, which has its own screen. */
  thread?: Contact
  /** Nothing but text: still available in Éco. */
  textOnly?: boolean
  /** The arrival it is about. Opening the source brings it, if it has not come yet. */
  brings?: string
}

export interface PointInfo {
  speaker: Contact
  /** The fact that would contradict the phrase. */
  lyingFact: string
  /** The fact that would be strange but true. Absent when the phrase is never odd. */
  oddFact?: string
}

export interface FactInfo {
  source: Source
  /** The phrases it is about: together, they fit or they clash. Empty for the facts of no use. */
  about: PointId[]
}

export interface Arrival {
  /** In the Ink file. */
  knot: string
  thread: ThreadId
  seconds: number
  /** Without a time limit; absent for what never comes then. */
  actions?: number
}

export interface MapLook {
  title: string
  /** The button that opens it again. */
  again: string
  /** For screen readers: the drawing with its text, then the text alone. */
  region: string
  log: string
  /** Where the player is. */
  you: string
  /** Knows nothing more than the facts the player was given. */
  draw(facts: Fact[]): string
}

/** Drawings are markup, made with src/ui/parts.ts. */
export interface Look {
  /** Of the album, on the entry page. */
  cover(): string
  scene(): string
  portrait(who: Contact): string
  map: MapLook
  /** `went` is where the player left for, or null when they never did. */
  endPanel(ending: Ending, right: Contact, went: Contact | null): string
  /** What became of each of the others, for an end that tells. */
  reveal(right: Contact): { who: Contact; title: string; panel: string; story: string }[]
}

export interface Episode {
  id: EpisodeId
  title: string
  /** On the entry page: the situation, then the rule. */
  intro: string[]
  rule: string[]
  contacts: ContactInfo[]
  /** Senders whose notices show on the lock screen. */
  notices: { id: ThreadId; name: string }[]
  sources: SourceInfo[]
  points: Record<PointId, PointInfo>
  /** Every fact of the story, by its #fact tag. */
  facts: Record<string, FactInfo>
  /** In all. One per person at most. */
  accusations: number
  /** The only prices that do not come from Ink. */
  prices: { confront: number; ecoExit: number }
  batteries: { timed: number; untimed: number }
  /** From `start`, in minutes after midnight, `minutes` of the game pass in `seconds` real ones. Then the night is over. */
  clock: { start: number; minutes: number; seconds: number }
  /** In order. What is due at the same time comes in this order too. */
  arrivals: Arrival[]
  /** Every night the player can get, each once, with the first jokes. */
  allNights(): WeightedNight[]
  /** Calls rng once. Each night comes as often as its weight says, with any of the jokes. */
  drawNight(rng: () => number): Night
  /** The night that a `?nuit=` code asks for, if there is one. */
  parseNight(text: string): Night | undefined
  /** Compiled from this night's file in story/. */
  story: Record<string, unknown>
  /** The title of each ending. */
  endings: Record<Ending, string>
  look: Look
}
