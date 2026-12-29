import { Story as InkStory } from 'inkjs'
import type { Contact, Episode, ExcuseId, Night, PointId, QuestionId, Source, ThreadId } from '../episodes/types'
import { pointState } from '../game/night'
import type { Answer } from '../game/rules'

export type Action =
  | { kind: 'check'; id: Source }
  | { kind: 'reply'; to: Contact }
  | { kind: 'open'; id: string }
  | { kind: 'leave'; to: Contact }
  | { kind: 'answer'; id: ExcuseId }

export interface Option {
  /** Unique across all threads. */
  key: string
  text: string
  cost: number
  action: Action
}

export interface Line {
  /** 'moi' is the player's own message, 'recit' the narration. In a group, the member who writes. */
  from: ThreadId | 'recit' | 'moi'
  text: string
  caption?: string
  /** This line is a phrase that can be confronted. */
  phrase?: PointId
  /** This line is a fact, with this id. */
  fact?: string
  /** What this fact is about, when only the lines around it say so. */
  alone?: string
  /** This line puts a question to the player. */
  question?: QuestionId
  /**
   * What this line does with an answer: it accepts it, or it sends it back, then shows a fact against it, then concludes.
   * The player just did the same with an accusation: the screen shows it with the same cards.
   */
  beat?: 'accepts' | 'quotes' | 'proves' | 'refuses'
}

/** The words of a fact away from the lines around it. */
export const standing = ({ alone, text }: Line): string => (alone ? `${alone}. ${text}` : text)

/** What can be done outside the answers to a contact: the sources, the notices, the departures. */
export const ACTIONS = 'actions'
type Thread = Contact | typeof ACTIONS

/** The knot of each answer. A dodge and an explanation are about one phrase, the others only have a voice. */
const ANSWER_KNOTS: Record<Answer, (phrase: PointId, speaker: Contact) => string> = {
  dodge: (phrase) => `esquive_${phrase}`,
  explain: (phrase) => `explique_${phrase}`,
  agree: (_phrase, speaker) => `accord_${speaker}`,
  unrelated: (_phrase, speaker) => `rapport_${speaker}`,
}

/** Flow for the knots played one by one, apart from the threads and their choices. */
const PLAY_FLOW = 'play'

/** Reads the Ink story of a night. Battery, arrivals and eco are not its business. */
export class Story {
  private readonly ink: InkStory
  private readonly offered = new Map<Thread, Option[]>()

  constructor(private readonly episode: Episode, night: Night) {
    this.ink = new InkStory(episode.story)
    const variables = this.ink.variablesState
    variables.$('present', night.right)
    variables.$('saveur', night.flavour)
    for (const point of Object.keys(episode.points)) {
      variables.$(`v_${point}`, night.versions[point])
      variables.$(`e_${point}`, pointState(night, point))
    }
    for (const [name, value] of Object.entries(night.values ?? {})) variables.$(name, value)
  }

  /** For a night of questions: whether time counts, which some prices depend on. */
  setTimed(timed: boolean): void {
    this.ink.variablesState.$('limite', timed)
  }

  /** Plays one knot, such as 'decor' or 'fin_vu'. */
  play(knot: string): Line[] {
    return this.enter(PLAY_FLOW, knot)
  }

  /** The player sends both texts, then the contact answers. */
  confront(phrase: { id: PointId; text: string }, fact: { text: string }, answer: Answer): Line[] {
    this.ink.variablesState.$('phrase_citee', phrase.text)
    this.ink.variablesState.$('fait_cite', fact.text)
    return [...this.play('confronter'), ...this.play(ANSWER_KNOTS[answer](phrase.id, this.episode.points[phrase.id].speaker))]
  }

  /** An excuse was refused: the contact sends it back with the facts, then either waits for another or comes. */
  refuse(excuse: string, facts: string[], isLast: boolean): Line[] {
    this.ink.variablesState.$('phrase_citee', excuse)
    const told = facts.map((text): Line => ({ from: 'recit', text, beat: 'proves' }))
    return [
      ...withBeat('quotes', this.play('refuser')), ...told,
      ...withBeat('refuses', this.play(isLast ? 'dernier_faux_pas' : 'premier_faux_pas')),
    ]
  }

  /** An excuse has held: the contact believes it, then asks the next question. */
  accept(question: QuestionId): Line[] {
    return withBeat('accepts', this.play(`tient_${question}`))
  }

  /** For the end screen: why a refused excuse could not hold, given the first fact against it. */
  why(excuse: ExcuseId, fact: string): string {
    this.ink.variablesState.$('excuse_refusee', excuse)
    this.ink.variablesState.$('fait_decisif', fact)
    return this.play('pourquoi').map(({ text }) => text).join(' ')
  }

  /** The words of a fact as its source gives them, able to stand alone, whether the player opened it or not. */
  factText(source: Source, id: string): string {
    const line = this.play(`check_${source}`).find(({ fact }) => fact === id)
    if (!line) throw new Error(`No fact "${id}" in source "${source}"`)
    return standing(line)
  }

  /** Before the knots of the end: where the player went, if they left, and how many lies they found. */
  conclude(went: Contact | null, found: number): void {
    this.ink.variablesState.$('parti', went ?? '')
    this.ink.variablesState.$('trouves', found)
  }

  /** For a night of questions, before the knots of the end too: why it ends. */
  explain(isDead: boolean, allHeld: boolean, slips: number, talks: number): void {
    this.ink.variablesState.$('batterie_vide', isDead)
    this.ink.variablesState.$('tout_tient', allHeld)
    this.ink.variablesState.$('faux_pas', slips)
    this.ink.variablesState.$('bavardages', talks)
  }

  /** Every option not used yet in this thread. */
  options(thread: Thread): Option[] {
    // Asked several times a second, but only a choice changes them.
    let options = this.offered.get(thread)
    if (!options) {
      options = this.readOptions(thread)
      this.offered.set(thread, options)
    }
    return options
  }

  choose(thread: Thread, key: string): Line[] {
    const index = this.readOptions(thread).findIndex((option) => option.key === key)
    if (index < 0) throw new Error(`No option "${key}" in thread "${thread}"`)
    this.offered.delete(thread)
    this.ink.ChooseChoiceIndex(index)
    return this.readLines()
  }

  private readOptions(thread: Thread): Option[] {
    // Going back through the hub is what makes Ink drop the used choices.
    this.enter(thread, `fil_${thread}`)
    return this.ink.currentChoices.map((choice) => {
      const tags = readTags(choice.tags)
      return {
        key: requireTag(tags, 'key', choice.text),
        text: choice.text,
        cost: Number(requireTag(tags, 'cost', choice.text)),
        action: readAction(requireTag(tags, 'do', choice.text)),
      }
    })
  }

  private enter(flow: string, knot: string): Line[] {
    this.ink.SwitchFlow(flow)
    this.ink.ChoosePathString(knot)
    return this.readLines()
  }

  private readLines(): Line[] {
    const lines: Line[] = []
    while (this.ink.canContinue) {
      const text = (this.ink.Continue() ?? '').trim()
      if (text === '') continue
      const tags = readTags(this.ink.currentTags)
      const caption = tags.get('caption')
      const phrase = tags.get('phrase')
      const fact = tags.get('fact')
      const alone = tags.get('alone')
      const question = tags.get('question')
      lines.push({
        from: tags.get('from') ?? 'recit',
        text,
        ...(caption ? { caption } : {}),
        ...(phrase ? { phrase } : {}),
        ...(fact ? { fact } : {}),
        ...(alone ? { alone } : {}),
        ...(question ? { question } : {}),
      })
    }
    return lines
  }
}

/** The first line says it all: the ones after it are ordinary messages. */
const withBeat = (beat: Line['beat'], [first, ...rest]: Line[]): Line[] => [{ ...first, beat }, ...rest]

/** Reads 'name:value' tags. The value may hold colons too, as in 'do:leave:someone'. */
function readTags(tags: string[] | null): Map<string, string> {
  return new Map((tags ?? []).map((tag) => {
    const colon = tag.indexOf(':')
    return [tag.slice(0, colon).trim(), tag.slice(colon + 1).trim()]
  }))
}

function requireTag(tags: Map<string, string>, name: string, choice: string): string {
  const value = tags.get(name)
  if (!value) throw new Error(`Choice "${choice}" has no "${name}" tag`)
  return value
}

function readAction(tag: string): Action {
  const [kind, target] = tag.split(':')
  switch (kind) {
    case 'check': return { kind, id: target }
    case 'answer': return { kind, id: target }
    case 'open': return { kind, id: target }
    case 'reply':
    case 'leave': return { kind, to: target }
    default: throw new Error(`Unknown action "${tag}"`)
  }
}
