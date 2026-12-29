/** What a night is made of. The engine and the screens know nothing else about it. */
import type { Fact } from '../game/rules'
import type { Mood } from '../ui/parts'

// Names that each night chooses. They are also the words of its Ink tags and variables.
export type EpisodeId = string
export type Contact = string
/** What a contact says that can be confronted. */
export type PointId = string
export type Source = string
/** A conversation, or the notices of one sender. */
export type ThreadId = string
/** Something the player can answer to a contact. */
export type ExcuseId = string
export type QuestionId = string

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
  /** What else its texts say, by the name of the Ink variable: written as the player will read it. */
  values?: Record<string, string>
  /** What only the end screen may say. Never given to the texts. */
  truth?: Record<string, string>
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
  /** For a group: who writes in it. Each message says from whom it is. */
  members?: { id: string; name: string }[]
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
  /** One drawing, followed by the same in writing. Knows nothing more than the facts the player was given. */
  draw?(facts: Fact[]): string
  /** In its place, for a map that is read rather than looked at: one card for each place. Knows nothing more either. */
  places?(facts: Fact[]): PlaceInfo[]
}

export interface PlaceInfo {
  name: string
  drawing: string
  /** What is true of this place, each with its own sign. */
  notices: { sign: string; name: string; text: string }[]
}

/** Drawings are markup, made with src/ui/parts.ts. */
export interface Look {
  /** Of the album, on the entry page. */
  cover(): string
  scene(flavour: number): string
  /** Of a contact, or of a member of a group. The mood is only for what the player has just been told in words. */
  portrait(who: Contact, mood?: Mood): string
  map: MapLook
  /** `went` is where the player left for, or null when they never did. */
  endPanel(ending: Ending, right: Contact, went: Contact | null, flavour: number): string
  /** What the end may tell, by the person it is about, from the false phrases the player found. */
  reveal(night: Night, proven: PointId[]): { who: Contact; title: string; panel: string; story: string }[]
}

/** How the screens call what the player sends: a phrase and a fact. */
export interface Words {
  /** On the entry page, under the rule. */
  howTo: string
  /** On the lock screen, at first. */
  goal: string
  /** On the lock screen, once nothing is left to send. */
  over: string
  /** In a conversation, by how many are left. */
  left: string[]
  /** Under the button that opens the sending screen. Only for a night with one to send to each person: the others say how many are left. */
  invite?(name: string): string
  /** At the top of the sending screen. */
  once(name: string): string
  /** In place of the fact, until one is chosen. */
  factHint: string
  /** Why nothing more can be sent: to this person, then to anyone. */
  closed(name: string): string
  none: string
}

/** One of the hours to line up. */
export interface Moment {
  who: Contact
  place: string
  /** The phrase that gives the hour. Before it is heard, the hour is unknown. */
  phrase: PointId
  /** As announced, after the midnight before: an hour later may go past 24:00, so sort these, not the text. */
  minutes: number
}

/** Questions that a contact puts to the player, one after the other. Each answer is judged at once. */
export interface Ask {
  /** Who asks. */
  by: Contact
  /** In order. The next one comes once an excuse has held. No two questions share an excuse. The end calls each by its title. */
  questions: { id: QuestionId; title: string; excuses: ExcuseId[] }[]
  /** This many refused excuses, on any question, end the night. */
  slips: number
  /** What a refused excuse costs in battery. One that holds is free. */
  price: number
  /** For each excuse that does not hold, the fact that contradicts it, or the few that do so together. */
  against(night: Night): Record<ExcuseId, string[]>
  /** What held, for each question. Only the end screen may ask. */
  holds(night: Night): Record<QuestionId, ExcuseId>
  words: AskWords
}

/** What the screens say around the questions. */
export interface AskWords {
  /** At the top of the conversation: before any refusal, then after one. */
  trusts: string
  doubts: string
  /** The same place, while the last refusal is read: too many of them, or an empty battery. */
  comes: string
  dark: string
  /** Before the excuses that held. */
  told: string
  /** Beside each question and beside the map: when the evening takes place. */
  date: string
  /** On an excuse that was refused. */
  refused: string
  /** What a refusal and the departure cost, before any answer. */
  prices(slip: number, departure: number): string
  /** In its place, when a refusal would empty the battery. */
  lastPrice: string
  /** Shows the excuses again, after a refusal. */
  another: string
  /** Goes on to the end, once the last refusal is read. */
  next: string
  /** Opens the small talk. */
  chat: string
  /** The screen with the facts found so far: its title, then what it says while there is none. */
  known: string
  nothing: string
  /** From there or from the map, back to the questions. */
  write: string
  /** On the end screen: the answers, or the questions when they did not all get one that held, the excuse that held, then the button for another game after a refusal. */
  answers: string
  questions: string
  held: string
  again: string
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
  words: Words
  /** For a night where the player lines up hours: it has a screen for that. */
  notebook?(night: Night): Moment[]
  /** For a night where the player is the one who gets checked. */
  ask?: Ask
  /** The only prices that do not come from Ink, with the price of a refused excuse. */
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
  /** Under the title: won, half won or lost, and why. */
  results: Record<Ending, string>
  look: Look
}
