import { Story as InkStory } from 'inkjs'
import { pointsTo, type CheckId, type Contact, type Night } from '../game/rules'
import compiled from './nuit.json'

export type Action =
  | { kind: 'check'; id: CheckId }
  | { kind: 'reply'; to: Contact }
  | { kind: 'accuse'; to: Contact }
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
}

export type Thread = Contact | 'actions'

const CHECKS: CheckId[] = ['hist', 'photo', 'vocal', 'carte', 'appel']

/** Flow for the knots played one by one, apart from the threads and their choices. */
const PLAY_FLOW = 'play'

/** Reads the Ink story. Battery, arrivals and eco are not its business. */
export class Story {
  private readonly ink = new InkStory(compiled as Record<string, unknown>)

  constructor(night: Night) {
    const variables = this.ink.variablesState
    variables.$('verite', night.truth)
    for (const id of CHECKS) variables.$(`p_${id}`, pointsTo(night, id))
  }

  /** Plays one knot, such as 'leo_0', 'check_hist' or 'fin_vu'. */
  play(knot: string): Line[] {
    return this.enter(PLAY_FLOW, knot)
  }

  /** Every option not used yet in this thread. */
  options(thread: Thread): Option[] {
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

  choose(thread: Thread, key: string): Line[] {
    const index = this.options(thread).findIndex((option) => option.key === key)
    if (index < 0) throw new Error(`No option "${key}" in thread "${thread}"`)
    this.ink.ChooseChoiceIndex(index)
    return this.readLines()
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
      lines.push({
        from: (tags.get('from') ?? 'recit') as Line['from'],
        text,
        ...(caption ? { caption } : {}),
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
    case 'check': return { kind, id: target as CheckId }
    case 'open': return { kind, id: target }
    case 'reply':
    case 'accuse':
    case 'leave': return { kind, to: target as Contact }
    default: throw new Error(`Unknown action "${tag}"`)
  }
}
