import { Story, type Line, type Option, type Thread } from '../story/story'
import * as rules from './rules'
import type { Contact, Fact, GameState, Night, Phrase, PointId, Source } from './rules'

type MessageThread = Contact | 'nuit' | 'pub'

export interface View {
  state: GameState
  /** '23:47' to '00:12'. */
  clock: string
  threads: Record<MessageThread, Line[]>
  /** The date, the music and the bracelets, true whoever lies. */
  decor: Line[]
  /** What each contact said that can be confronted, in the order heard. */
  phrases: Record<Contact, Phrase[]>
  /** In the order found. */
  facts: Fact[]
  /** Whether a pair can be sent to each contact now. `reason` says why not. */
  confronting: Record<Contact, { cost: number; enabled: boolean; reason?: string }>
  /** What the map check showed. */
  map: Line[]
  /** `reason` says why it is refused, `warning` what it leads to. */
  options: (Option & { enabled: boolean; reason?: string; warning?: string })[]
  /** Empty until the end. */
  epilogue: Line[]
}

interface Arrival {
  knot: string
  thread: MessageThread
  seconds: number
  /** Without a time limit; absent for what never comes then. */
  actions?: number
}

const ARRIVALS: Arrival[] = [
  { knot: 'leo_0', thread: 'leo', seconds: 0, actions: 0 },
  { knot: 'ines_0', thread: 'ines', seconds: 15, actions: 0 },
  { knot: 'nuit_0', thread: 'nuit', seconds: 37.5, actions: 1 },
  { knot: 'leo_1', thread: 'leo', seconds: 67.5, actions: 1 },
  { knot: 'pub_0', thread: 'pub', seconds: 90, actions: 3 },
  { knot: 'ines_1', thread: 'ines', seconds: 120, actions: 2 },
  { knot: 'leo_2', thread: 'leo', seconds: 180, actions: 4 },
  { knot: 'ines_2', thread: 'ines', seconds: 225, actions: 5 },
  { knot: 'nuit_1', thread: 'nuit', seconds: 270, actions: 6 },
  { knot: 'leo_3', thread: 'leo', seconds: 315, actions: 7 },
  { knot: 'ines_3', thread: 'ines', seconds: 337.5, actions: 8 },
  { knot: 'dernier_appel', thread: 'nuit', seconds: 405 },
]

/** The message a source is about. Opening the source brings it, if it has not come yet. */
const BROUGHT_BY: Partial<Record<Source, string>> = { hist: 'leo_1', photo: 'ines_1' }

const START_MINUTE = 23 * 60 + 47
/** The night lasts 25 minutes in the game. */
const GAME_SECONDS_PER_SECOND = (25 * 60) / rules.NIGHT_SECONDS
/** A longer step means the page was asleep. */
const MAX_STEP = 1
/** Absorbs the rounding of many small steps. */
const EPSILON = 1e-6

const NAMES: Record<Contact, string> = { leo: 'Léo', ines: 'Inès' }
const ECO_REASON = 'Indisponible en Éco'

const isContact = (thread: MessageThread): thread is Contact => thread === 'leo' || thread === 'ines'

type Offer = View['options'][number] & { thread: Thread }

/** One game: the clock, the messages that arrive and what the player does. */
export class Session {
  private state: GameState
  private readonly story: Story
  private readonly threads: View['threads'] = { leo: [], ines: [], nuit: [], pub: [] }
  private readonly decor: Line[]
  private readonly phrases: View['phrases'] = { leo: [], ines: [] }
  private readonly facts: Fact[] = []
  private map: Line[] = []
  private epilogue: Line[] = []
  private pending = ARRIVALS
  /** Notifications received, whose content can be bought. */
  private readonly notified = new Set<string>()
  private actions = 0
  private paused = false
  private readonly listeners = new Set<(view: View) => void>()

  constructor(night: Night, timed: boolean) {
    this.state = rules.newGame(structuredClone(night), timed)
    this.story = new Story(night)
    this.decor = this.story.play('decor')
    this.deliver()
  }

  view(): View {
    return structuredClone({
      state: this.state,
      clock: this.clock(),
      threads: this.threads,
      decor: this.decor,
      phrases: this.phrases,
      facts: this.facts,
      confronting: { leo: this.confronting('leo'), ines: this.confronting('ines') },
      map: this.map,
      options: this.offers().map(({ thread, ...option }) => option),
      epilogue: this.epilogue,
    })
  }

  advance(seconds: number): void {
    if (this.paused || !(seconds > 0)) return
    const next = rules.tick(this.state, Math.min(seconds, MAX_STEP))
    if (next === this.state) return
    this.state = next
    if (next.ending) this.finish()
    else this.deliver()
    this.notify()
  }

  /** Does nothing for a key that is not on offer, so a double tap pays once. */
  act(key: string): void {
    const offer = this.offers().find((candidate) => candidate.key === key)
    if (!offer?.enabled) return
    const { action, cost, thread } = offer
    const lines = this.story.choose(thread, key)
    switch (action.kind) {
      case 'check':
        this.state = rules.check(this.state, action.id, cost)
        this.deliver(({ knot }) => knot === BROUGHT_BY[action.id])
        for (const { fact, text } of lines) if (fact) this.facts.push({ id: fact, source: action.id, text })
        if (action.id === 'carte') this.map = lines
        else this.write(action.id === 'photo' ? 'ines' : 'leo', lines)
        break
      case 'open':
        this.state = rules.spend(this.state, cost)
        this.write(ARRIVALS.find((arrival) => arrival.knot === action.id)!.thread, lines)
        break
      case 'reply':
        this.state = rules.spend(this.state, cost)
        this.write(action.to, lines)
        break
      case 'leave':
        this.state = rules.leave(this.state, action.to, cost)
        break
    }
    this.settle(action.kind === 'leave' ? lines : [])
  }

  /**
   * Sends a contact one of their phrases and a fact. Tells whether it was sent:
   * a pair not heard, not found or for someone already accused is refused and free.
   */
  confront(to: Contact, phraseId: PointId, factId: string): boolean {
    const phrase = this.phrases[to].find(({ id }) => id === phraseId)
    const fact = this.facts.find(({ id }) => id === factId)
    if (!phrase || !fact || !rules.canConfront(this.state, phraseId, factId)) return false
    this.state = rules.confront(this.state, phraseId, factId)
    const answer = rules.answerTo(this.state.night, phraseId, factId)
    this.write(to, [...this.story.confront(phrase, fact, answer), ...this.story.play(`stop_${to}`)])
    this.settle()
    return true
  }

  toggleEco(): void {
    const next = rules.toggleEco(this.state)
    if (next === this.state) return
    this.state = next
    this.notify()
  }

  pause(): void {
    this.paused = true
  }

  resume(): void {
    this.paused = false
  }

  subscribe(fn: (view: View) => void): () => void {
    this.listeners.add(fn)
    return () => void this.listeners.delete(fn)
  }

  /** After each action: the end, or the messages that waited for it. */
  private settle(walk: Line[] = []): void {
    this.actions++
    if (this.state.ending) this.finish(walk)
    else this.deliver()
    this.notify()
  }

  /** A phrase is heard as soon as it is in a thread. */
  private write(thread: MessageThread, lines: Line[]): void {
    this.threads[thread].push(...lines)
    for (const { phrase, text } of lines) {
      if (!phrase) continue
      this.state = rules.hear(this.state, phrase)
      this.phrases[rules.speakerOf(phrase)].push({ id: phrase, text })
    }
  }

  private confronting(who: Contact): View['confronting'][Contact] {
    const { state } = this
    const cost = rules.CONFRONT_COST
    if (state.ending) return { cost, enabled: false }
    if (!state.arrived[who]) return { cost, enabled: false, reason: 'Pas encore de message' }
    if (state.closed.includes(who)) {
      return { cost, enabled: false, reason: `${NAMES[who]} ne répond plus aux accusations` }
    }
    return { cost, ...availability(rules.canAfford(state, cost)) }
  }

  private notify(): void {
    for (const listener of this.listeners) listener(this.view())
  }

  private clock(): string {
    const passed = Math.floor((this.state.elapsed * GAME_SECONDS_PER_SECOND + EPSILON) / 60)
    const minute = (START_MINUTE + passed) % (24 * 60)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`
  }

  private isDue({ seconds, actions }: Arrival): boolean {
    return this.state.timed
      ? seconds <= this.state.elapsed + EPSILON
      : actions !== undefined && actions <= this.actions
  }

  /** Plays what is due, in table order, once each. */
  private deliver(isDue = (arrival: Arrival) => this.isDue(arrival)): void {
    const due = this.pending.filter(isDue)
    this.pending = this.pending.filter((arrival) => !isDue(arrival))
    for (const { knot, thread } of due) {
      if (isContact(thread)) {
        this.state = rules.arrive(this.state, thread)
      } else {
        this.notified.add(knot)
      }
      this.write(thread, this.story.play(knot))
    }
  }

  private finish(walk: Line[] = []): void {
    const { ending } = this.state
    const stopped = walk.length > 0 && ending === 'vu'
    const knots = [...(stopped ? ['ecran_eteint'] : []), `fin_${ending}`]
    this.epilogue = [...walk, ...knots.flatMap((knot) => this.story.play(knot))]
  }

  private offers(): Offer[] {
    const state = this.state
    if (state.ending) return []
    const offers: Offer[] = []

    for (const thread of ['leo', 'ines'] as const) {
      if (!state.arrived[thread]) continue
      for (const option of this.story.options(thread)) {
        offers.push({ ...option, thread, ...availability(rules.canAfford(state, option.cost)) })
      }
    }

    for (const option of this.story.options('actions')) {
      const { action, cost } = option
      const thread = 'actions'
      switch (action.kind) {
        case 'check': {
          if (action.id === 'photo' && !state.arrived.ines) break
          const reason = rules.blockedByEco(state, action.id) ? ECO_REASON : undefined
          offers.push({ ...option, thread, ...availability(rules.canCheck(state, action.id, cost), reason) })
          break
        }
        case 'open':
          if (this.notified.has(action.id)) {
            const blocked = rules.blockedByEco(state)
            const reason = blocked ? ECO_REASON : undefined
            offers.push({ ...option, thread, ...availability(!blocked && rules.canAfford(state, cost), reason) })
          }
          break
        case 'leave':
          // Never disabled for battery: it may die on the way.
          if (rules.canLeave(state)) {
            const warning = state.battery < cost ? { warning: 'Ton téléphone s\'éteindra en route.' } : {}
            offers.push({ ...option, thread, enabled: true, ...warning })
          }
          break
      }
    }
    return offers
  }
}

function availability(enabled: boolean, reason = 'Pas assez de batterie') {
  return enabled ? { enabled } : { enabled, reason }
}
