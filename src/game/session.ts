import { Story, type Line, type Option, type Thread } from '../story/story'
import * as rules from './rules'
import type { Contact, GameState, Night } from './rules'

type MessageThread = Contact | 'nuit' | 'pub'

export interface View {
  state: GameState
  /** '23:47' to '00:12'. */
  clock: string
  threads: Record<MessageThread, Line[]>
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
  { knot: 'ines_0', thread: 'ines', seconds: 10, actions: 0 },
  { knot: 'nuit_0', thread: 'nuit', seconds: 25, actions: 1 },
  { knot: 'leo_1', thread: 'leo', seconds: 45, actions: 2 },
  { knot: 'pub_0', thread: 'pub', seconds: 60, actions: 3 },
  { knot: 'ines_1', thread: 'ines', seconds: 80, actions: 4 },
  { knot: 'leo_2', thread: 'leo', seconds: 120, actions: 5 },
  { knot: 'ines_2', thread: 'ines', seconds: 150, actions: 6 },
  { knot: 'nuit_1', thread: 'nuit', seconds: 180, actions: 7 },
  { knot: 'leo_3', thread: 'leo', seconds: 210, actions: 8 },
  { knot: 'ines_3', thread: 'ines', seconds: 225, actions: 9 },
  { knot: 'dernier_appel', thread: 'nuit', seconds: 270 },
]

const START_MINUTE = 23 * 60 + 47
const GAME_SECONDS_PER_SECOND = 5
/** A longer step means the page was asleep. */
const MAX_STEP = 1
/** Absorbs the rounding of many small steps. */
const EPSILON = 1e-6

const isContact = (thread: MessageThread): thread is Contact => thread === 'leo' || thread === 'ines'

type Offer = View['options'][number] & { thread: Thread }

/** One game: the clock, the messages that arrive and what the player does. */
export class Session {
  private state: GameState
  private readonly story: Story
  private readonly threads: View['threads'] = { leo: [], ines: [], nuit: [], pub: [] }
  private map: Line[] = []
  private epilogue: Line[] = []
  private pending = ARRIVALS
  /** Notifications received, whose content can be bought. */
  private readonly notified = new Set<string>()
  private actions = 0
  private paused = false
  private readonly listeners = new Set<(view: View) => void>()

  constructor(night: Night, timed: boolean) {
    this.state = rules.newGame({ ...night }, timed)
    this.story = new Story(night)
    this.deliver()
  }

  view(): View {
    return structuredClone({
      state: this.state,
      clock: this.clock(),
      threads: this.threads,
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
        if (action.id === 'carte') this.map = lines
        else this.threads[action.id === 'photo' ? 'ines' : 'leo'].push(...lines)
        break
      case 'open':
        this.state = rules.spend(this.state, cost)
        this.threads[ARRIVALS.find((arrival) => arrival.knot === action.id)!.thread].push(...lines)
        break
      case 'reply':
        this.state = rules.spend(this.state, cost)
        this.threads[action.to].push(...lines)
        break
      case 'accuse': {
        this.state = rules.accuse(this.state, action.to, cost)
        const reaction = this.state.patience[action.to] === 0 ? 'parti' : 'averti'
        this.threads[action.to].push(...lines, ...this.story.play(`${reaction}_${action.to}`))
        break
      }
      case 'leave':
        this.state = rules.leave(this.state, action.to, cost)
        break
    }
    this.actions++
    if (this.state.ending) this.finish(action.kind === 'leave' ? lines : [])
    else this.deliver()
    this.notify()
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

  private notify(): void {
    for (const listener of this.listeners) listener(this.view())
  }

  private clock(): string {
    const passed = Math.floor((this.state.elapsed * GAME_SECONDS_PER_SECOND + EPSILON) / 60)
    const minute = (START_MINUTE + passed) % (24 * 60)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`
  }

  /** Plays what is due, in table order. A contact who is gone writes no more. */
  private deliver(): void {
    const { timed, elapsed } = this.state
    const isDue = ({ seconds, actions }: Arrival) => timed
      ? seconds <= elapsed + EPSILON
      : actions !== undefined && actions <= this.actions
    const due = this.pending.filter(isDue)
    this.pending = this.pending.filter((arrival) => !isDue(arrival))
    for (const { knot, thread } of due) {
      if (isContact(thread)) {
        if (this.state.patience[thread] === 0) continue
        this.state = rules.arrive(this.state, thread)
      } else {
        this.notified.add(knot)
      }
      this.threads[thread].push(...this.story.play(knot))
    }
  }

  private finish(walk: Line[] = []): void {
    const { ending, lucky, night } = this.state
    const stopped = walk.length > 0 && ending === 'vu'
    const knots = [
      ...(stopped ? ['ecran_eteint'] : []), `fin_${ending}`, ...(lucky ? ['chance'] : []), `explique_${night.wrong}`,
    ]
    this.epilogue = [...walk, ...knots.flatMap((knot) => this.story.play(knot))]
  }

  private offers(): Offer[] {
    const state = this.state
    if (state.ending) return []
    const writing = (who: Contact) => state.arrived[who] && state.patience[who] > 0
    const offers: Offer[] = []

    for (const thread of ['leo', 'ines'] as const) {
      if (!writing(thread)) continue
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
          if (action.id === 'appel' && state.patience.leo === 0) break
          const blockedByEco = state.timed && state.eco && action.id !== 'hist'
          const reason = blockedByEco ? 'Indisponible en Éco' : undefined
          offers.push({ ...option, thread, ...availability(rules.canCheck(state, action.id, cost), reason) })
          break
        }
        case 'open':
          if (this.notified.has(action.id)) {
            offers.push({ ...option, thread, ...availability(rules.canAfford(state, cost)) })
          }
          break
        case 'leave':
          // Never disabled for battery: it may die on the way.
          if (rules.canLeave(state, action.to)) {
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
