import { Story as InkStory } from 'inkjs'
import { POINTS, pointState } from '../game/night'
import { speakerOf, type Answer, type Contact, type Night, type PointId, type Source } from '../game/rules'
import compiled from './nuit.json'

export type Action =
  | { kind: 'check'; id: Source }
  | { kind: 'reply'; to: Contact }
  | { kind: 'open'; id: string }
  | { kind: 'leave'; to: Contact }

export interface Option {
  /** Unique across all threads. */
  key: string
  text: string
  cost: number
  action: Action
}

export interface Line {
  /** 'moi' is the player's own message, 'recit' the narration. */
  from: Contact | 'nuit' | 'pub' | 'recit' | 'moi'
  text: string
  caption?: string
  /** This line is a phrase that can be confronted. */
  phrase?: PointId
  /** This line is a fact, with this id. */
  fact?: string
}

export type Thread = Contact | 'actions'

/** The knot of each answer. A dodge and an explanation are about one phrase, the others only have a voice. */
const ANSWER_KNOTS: Record<Answer, (phrase: PointId) => string> = {
  dodge: (phrase) => `esquive_${phrase}`,
  explain: (phrase) => `explique_${phrase}`,
  agree: (phrase) => `accord_${speakerOf(phrase)}`,
  compare: (phrase) => `compare_${speakerOf(phrase)}`,
  unrelated: (phrase) => `rapport_${speakerOf(phrase)}`,
}

/** Flow for the knots played one by one, apart from the threads and their choices. */
const PLAY_FLOW = 'play'

/** Reads the Ink story. Battery, arrivals and eco are not its business. */
export class Story {
  private readonly ink = new InkStory(compiled as Record<string, unknown>)
  private readonly offered = new Map<Thread, Option[]>()

  constructor(night: Night) {
    const variables = this.ink.variablesState
    variables.$('verite', night.truth)
    for (const point of POINTS) {
      variables.$(`v_${point}`, night.versions[point])
      variables.$(`e_${point}`, pointState(night, point))
    }
  }

  /** Plays one knot, such as 'leo_0', 'check_hist' or 'fin_vu'. */
  play(knot: string): Line[] {
    return this.enter(PLAY_FLOW, knot)
  }

  /** The player sends both texts, then the contact answers. */
  confront(phrase: { id: PointId; text: string }, fact: { text: string }, answer: Answer): Line[] {
    this.ink.variablesState.$('phrase_citee', phrase.text)
    this.ink.variablesState.$('fait_cite', fact.text)
    return [...this.play('confronter'), ...this.play(ANSWER_KNOTS[answer](phrase.id))]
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
      const phrase = tags.get('phrase') as PointId | undefined
      const fact = tags.get('fact')
      lines.push({
        from: (tags.get('from') ?? 'recit') as Line['from'],
        text,
        ...(caption ? { caption } : {}),
        ...(phrase ? { phrase } : {}),
        ...(fact ? { fact } : {}),
      })
    }
    return lines
  }
}

/** Reads 'name:value' tags. The value may hold colons too, as in 'do:check:hist'. */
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
    case 'check': return { kind, id: target as Source }
    case 'open': return { kind, id: target }
    case 'reply':
    case 'leave': return { kind, to: target as Contact }
    default: throw new Error(`Unknown action "${tag}"`)
  }
}
