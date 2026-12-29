import type { Arrival, Contact, Episode, ExcuseId, Night, PointId, Source, SourceInfo, ThreadId } from '../episodes/types'
import { ACTIONS, Story, standing, type Line, type Option } from '../story/story'
import { clockTime } from './clock'
import * as rules from './rules'
import type { Fact, GameState, Phrase } from './rules'

export interface View {
  state: GameState
  /** The time in the game, such as '23:47'. */
  clock: string
  threads: Record<ThreadId, Line[]>
  /** What the locked phone and the place show, true whoever lies. */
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
  /** The words of every excuse, as on its button. Empty when nobody asks anything. */
  excuses: Record<ExcuseId, string>
  /** What it costs to leave for the one who asks, from the start. */
  departure: number
  /** What each refused excuse ran into: the words of the player, the facts, then why they clash, for the end screen. */
  clashes: { excuse: ExcuseId; said: string; facts: string[]; why: string }[]
  /** At the end, when no excuse was refused: what the one who asked thought of each. Empty otherwise. */
  opinions: { excuse: ExcuseId; text: string }[]
  /** Empty until the end. */
  epilogue: Line[]
}

/** A longer step means the page was asleep. */
const MAX_STEP = 1
/** Absorbs the rounding of many small steps. */
const EPSILON = 1e-6

const ECO_REASON = 'Indisponible en Éco'

type Offer = View['options'][number] & { thread: Contact | typeof ACTIONS }

const byId = <T>(infos: readonly { id: string }[], make: () => T): Record<string, T> =>
  Object.fromEntries(infos.map(({ id }) => [id, make()]))

/** One game: the clock, the messages that arrive and what the player does. */
export class Session {
  private state: GameState
  private readonly story: Story
  private readonly threads: View['threads']
  private readonly decor: Line[]
  private readonly phrases: View['phrases']
  private readonly facts: Fact[] = []
  private map: Line[] = []
  private epilogue: Line[] = []
  private readonly clashes: View['clashes'] = []
  private opinions: View['opinions'] = []
  private readonly excuses: View['excuses'] = {}
  private departure = 0
  private pending: Arrival[]
  /** Notifications received, whose content can be bought. */
  private readonly notified = new Set<string>()
  private actions = 0
  /** Replies bought. */
  private talks = 0
  private paused = false
  private readonly listeners = new Set<(view: View) => void>()

  constructor(readonly episode: Episode, night: Night, timed: boolean) {
    this.state = rules.newGame(episode, structuredClone(night), timed)
    this.story = new Story(episode, night)
    this.threads = byId<Line[]>([...episode.contacts, ...episode.notices], () => [])
    this.phrases = byId<Phrase[]>(episode.contacts, () => [])
    this.pending = episode.arrivals
    this.decor = this.story.play('decor')
    if (episode.ask) {
      this.story.setTimed(timed)
      const { by } = episode.ask
      for (const { action, text } of this.story.options(by)) if (action.kind === 'answer') this.excuses[action.id] = text
      this.departure = this.story.options(ACTIONS).find(({ action }) => action.kind === 'leave' && action.to === by)!.cost
    }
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
      confronting: Object.fromEntries(this.episode.contacts.map(({ id }) => [id, this.confronting(id)])),
      map: this.map,
      options: this.offers().map(({ thread, ...option }) => option),
      excuses: this.excuses,
      departure: this.departure,
      clashes: this.clashes,
      opinions: this.opinions,
      epilogue: this.epilogue,
    })
  }

  advance(seconds: number): void {
    if (this.paused || !(seconds > 0)) return
    const next = rules.tick(this.episode, this.state, Math.min(seconds, MAX_STEP))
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
      case 'check': {
        const { thread: destination, brings } = this.source(action.id)
        this.state = rules.check(this.episode, this.state, action.id, cost)
        this.deliver(({ knot }) => knot === brings)
        for (const line of lines) if (line.fact) this.facts.push({ id: line.fact, source: action.id, text: standing(line) })
        if (destination) this.write(destination, lines)
        else this.map = lines
        break
      }
      case 'open':
        this.state = rules.spend(this.state, cost)
        this.write(this.episode.arrivals.find((arrival) => arrival.knot === action.id)!.thread, lines)
        break
      case 'reply':
        this.talks++
        this.state = rules.spend(this.state, cost)
        this.write(action.to, lines)
        break
      case 'answer':
        this.answer(action.id, lines)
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
    if (!phrase || !fact || !rules.canConfront(this.episode, this.state, phraseId, factId)) return false
    this.state = rules.confront(this.episode, this.state, phraseId, factId)
    const answer = rules.answerTo(this.episode, this.state.night, phraseId, factId)
    this.write(to, [...this.story.confront(phrase, fact, answer), ...this.story.play(`stop_${to}`)])
    this.settle()
    return true
  }

  toggleEco(): void {
    const next = rules.toggleEco(this.episode, this.state)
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

  private answer(excuse: ExcuseId, lines: Line[]): void {
    const { episode, story } = this
    const { by, against } = episode.ask!
    const [question] = this.state.questions
    this.state = rules.answer(episode, this.state, excuse)
    this.write(by, lines)
    if (!this.state.slips.includes(excuse)) {
      // The next question comes with it.
      this.write(by, story.accept(question))
      return
    }
    const said = lines.find(({ from }) => from === 'moi')!.text
    const contradicting = against(this.state.night)[excuse]
    const facts = contradicting.map((id) => story.factText(episode.facts[id].source, id))
    this.clashes.push({ excuse, said, facts, why: story.why(excuse, contradicting[0]) })
    this.write(by, story.refuse(said, facts, this.state.ending === 'arnaque'))
  }

  /** After each action: the end, or the messages that waited for it. */
  private settle(walk: Line[] = []): void {
    this.actions++
    if (this.state.ending) this.finish(walk)
    else this.deliver()
    this.notify()
  }

  /** A phrase is heard as soon as it is in a thread. */
  private write(thread: ThreadId, lines: Line[]): void {
    this.threads[thread].push(...lines)
    for (const { phrase, text } of lines) {
      if (!phrase) continue
      this.state = rules.hear(this.state, phrase)
      this.phrases[this.episode.points[phrase].speaker].push({ id: phrase, text })
    }
  }

  private confronting(who: Contact): View['confronting'][Contact] {
    const { state, episode } = this
    const cost = episode.prices.confront
    if (state.ending) return { cost, enabled: false }
    if (!state.arrived[who]) return { cost, enabled: false, reason: 'Pas encore de message' }
    if (state.closed.includes(who)) {
      const { name } = episode.contacts.find(({ id }) => id === who)!
      return { cost, enabled: false, reason: episode.words.closed(name) }
    }
    if (rules.accusationsLeft(episode, state) === 0) return { cost, enabled: false, reason: episode.words.none }
    return { cost, ...availability(rules.canAfford(state, cost)) }
  }

  private source(id: Source): SourceInfo {
    return this.episode.sources.find((source) => source.id === id)!
  }

  private notify(): void {
    for (const listener of this.listeners) listener(this.view())
  }

  private clock(): string {
    const { start, minutes, seconds } = this.episode.clock
    const passed = Math.floor(this.state.elapsed * (minutes / seconds) + EPSILON)
    return clockTime(start + passed)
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
      if (thread in this.state.arrived) this.state = rules.arrive(this.state, thread)
      else this.notified.add(knot)
      this.write(thread, this.story.play(knot))
    }
  }

  private finish(walk: Line[] = []): void {
    const { ending, went, proven, battery, questions, answers, slips } = this.state
    this.story.conclude(went, proven.length)
    if (this.episode.ask) this.story.explain(battery === 0, questions.length === 0, slips.length, this.talks)
    const stopped = walk.length > 0 && ending === 'vu'
    const knots = [...(stopped ? ['ecran_eteint'] : []), `fin_${ending}`]
    // Nobody asks anything in the other nights: no answers there.
    if (went && slips.length === 0) this.opinions = answers.map((excuse) => ({ excuse, text: this.story.play(`avis_${excuse}`)[0].text }))
    this.epilogue = [...walk, ...knots.flatMap((knot) => this.story.play(knot))]
  }

  private offers(): Offer[] {
    const { state, episode } = this
    if (state.ending) return []
    const offers: Offer[] = []
    const open = rules.openExcuses(episode, state)

    for (const { id: thread } of episode.contacts) {
      if (!state.arrived[thread]) continue
      for (const option of this.story.options(thread)) {
        if (option.action.kind === 'answer' && !open.includes(option.action.id)) continue
        offers.push({ ...option, thread, ...availability(rules.canAfford(state, option.cost)) })
      }
    }

    for (const option of this.story.options(ACTIONS)) {
      const { action, cost } = option
      const thread = ACTIONS
      switch (action.kind) {
        case 'check': {
          const { thread: destination } = this.source(action.id)
          if (destination && !state.arrived[destination]) break
          const reason = rules.blockedByEco(episode, state, action.id) ? ECO_REASON : undefined
          offers.push({ ...option, thread, ...availability(rules.canCheck(episode, state, action.id, cost), reason) })
          break
        }
        case 'open':
          if (this.notified.has(action.id)) {
            const blocked = rules.blockedByEco(episode, state)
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
