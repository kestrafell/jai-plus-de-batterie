import { describe, expect, it } from 'vitest'
import { allNights, POINTS } from '../src/game/night'
import {
  CONFRONT_COST, FACTS, answerTo, lyingFact, pairKey, speakerOf,
  type Contact, type Night, type PointId, type Source,
} from '../src/game/rules'
import { Session } from '../src/game/session'

const MODES = [{ timed: true }, { timed: false }]
const NIGHTS = allNights()
const SOURCES: Source[] = ['hist', 'photo', 'vocal', 'carte']
/** The question that brings each phrase. The two others come by themselves. */
const QUESTIONS: Partial<Record<PointId, string>> = { L1: 'leo_ou', L3: 'leo_quand', I2: 'ines_ou', I3: 'ines_arret' }

const honest = (night: Night): Contact => (night.truth === 'A' ? 'leo' : 'ines')
const liar = (night: Night): Contact => (night.truth === 'A' ? 'ines' : 'leo')

/** Mulberry32: the same games at each run. */
function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}

const pick = <T>(rng: () => number, list: readonly T[]): T => list[Math.floor(rng() * list.length)]

function shuffled<T>(rng: () => number, list: readonly T[]): T[] {
  return list.map((item) => ({ item, at: rng() })).sort((a, b) => a.at - b.at).map(({ item }) => item)
}

function wait(session: Session, seconds: number): void {
  for (let i = 0; i < seconds; i++) session.advance(1)
}

type Player = (session: Session, night: Night, rng: () => number) => void

/** Presses any button, and sends any pair, every five seconds. `leaves`: also the two departures. */
const randomTaps = (leaves: boolean): Player => (session, _night, rng) => {
  for (let taps = 0; taps < 100; taps++) {
    const view = session.view()
    if (view.state.ending) return
    const taken: (() => void)[] = view.options
      .filter(({ enabled, action }) => enabled && (leaves || action.kind !== 'leave'))
      .map(({ key }) => () => session.act(key))
    for (const to of ['leo', 'ines'] as const) {
      if (view.confronting[to].enabled && view.phrases[to].length > 0 && view.facts.length > 0) {
        taken.push(() => void session.confront(to, pick(rng, view.phrases[to]).id, pick(rng, view.facts).id))
      }
    }
    if (taken.length === 0) return
    pick(rng, taken)()
    wait(session, 5)
  }
}

interface Skill {
  /** Characters read per second. */
  reading: number
  /** Chance of seeing the contradiction when both elements are on screen. */
  notices: number
  /** Chance of taking an odd detail for the lie. */
  fooled: number
  /** The order in which the sources are opened. */
  order: (rng: () => number) => Source[]
}

const CAREFUL: Skill = { reading: 15, notices: 0.85, fooled: 0.2, order: (rng) => shuffled(rng, SOURCES) }
/** The same, who has worked out how much each source brings for its price. */
const PLANNER: Skill = { ...CAREFUL, order: () => ['hist', 'photo', 'carte', 'vocal'] }

/** The price of the departure, kept when opening a source. A question only keeps enough for a pair: proven, the way home can be dark. */
const KEPT = 15

/**
 * Reads everything, opens sources, asks what they need, confronts what seems to clash.
 * Without a proof, leaves for one of the two at random.
 */
const attentive = ({ reading, notices, fooled, order }: Skill): Player => (session, night, rng) => {
  const judged = new Set<string>()
  let read = 0
  const view = () => session.view()
  const digest = (thinking: number) => {
    const { threads, map } = view()
    const total = [...Object.values(threads).flat(), ...map].reduce((sum, { text }) => sum + text.length, 0)
    wait(session, thinking + (total - read) / reading)
    read = total
  }
  const has = (battery: number) => view().state.battery > battery
  const confrontWhatClashes = () => {
    const { phrases, facts } = view()
    for (const { id: phrase } of [...phrases.leo, ...phrases.ines]) {
      for (const { id: fact } of facts) {
        const key = pairKey(phrase, fact)
        if (judged.has(key)) continue
        judged.add(key)
        const answer = answerTo(night, phrase, fact)
        // The model knows the answer, the player only suspects it.
        const seems = answer === 'dodge' ? notices : answer === 'explain' ? fooled : 0
        if (rng() >= seems) continue
        wait(session, 10)
        session.confront(speakerOf(phrase), phrase, fact)
        digest(5)
        if (answer === 'dodge') return
      }
    }
  }

  digest(15)
  for (const source of order(rng)) {
    const points = POINTS.filter((point) => Object.values(FACTS).some((fact) => fact.source === source && fact.point === point))
    const offer = view().options.find(({ key }) => key === source)
    if (!offer?.enabled || !has(offer.cost + KEPT)) continue
    session.act(source)
    digest(5)
    for (const point of points) {
      const question = view().options.find(({ key }) => key === QUESTIONS[point])
      if (question && has(question.cost + CONFRONT_COST)) session.act(question.key)
      digest(5)
    }
    confrontWhatClashes()
    if (view().state.proven) break
  }
  if (view().state.ending) return
  // Phrases that came late, once everything affordable has been opened.
  if (!view().state.proven) {
    wait(session, 20)
    confrontWhatClashes()
  }
  session.act(`partir_${view().state.proven ? honest(night) : pick(rng, ['leo', 'ines'])}`)
}

/** One night in `step`, which shares no factor with the way nights are listed. Same draws at each run. */
function play(player: Player, timed: boolean, step: number) {
  let proven = 0
  let home = 0
  let games = 0
  for (let i = 0; i < NIGHTS.length; i += step) {
    const session = new Session(NIGHTS[i], timed)
    player(session, NIGHTS[i], seeded(i + 1))
    const { state } = session.view()
    games++
    if (state.proven) proven++
    if (['rentre', 'eteint', 'hasard'].includes(state.ending ?? '')) home++
  }
  return { proven: proven / games, home: home / games }
}

describe.each(MODES)('simulated players, timed: $timed', ({ timed }) => {
  it.each([true, false])('random taps almost never prove the lie, leaving allowed: %s', (leaves) => {
    expect(play(randomTaps(leaves), timed, 11).proven).toBeLessThan(0.1)
  })

  it('a careful player proves it 5 to 8 times out of 10', { timeout: 30_000 }, () => {
    const { proven, home } = play(attentive(CAREFUL), timed, 5)
    expect(proven).toBeGreaterThan(0.5)
    expect(proven).toBeLessThan(0.8)
    expect(home).toBeGreaterThan(proven)
  })

  it('knowing the best order does not make it certain', { timeout: 30_000 }, () => {
    expect(play(attentive(PLANNER), timed, 11).proven).toBeLessThan(0.8)
  })
})

/** Goes straight to the two elements, then sends them. */
function proveDirectly(session: Session, night: Night): void {
  const factId = lyingFact(night)
  // Inès has written by then.
  wait(session, 15)
  session.act(FACTS[factId].source)
  const question = QUESTIONS[night.lie]
  if (question) session.act(question)
  // Its phrase comes with time, or with the actions before it.
  else if (night.lie === 'I1') session.act('ouvrir_nuit_0')
  for (let i = 0; i < 120 && !session.confront(liar(night), night.lie, factId); i++) session.advance(1)
}

describe.each(MODES)('for someone who knows where to look, timed: $timed', ({ timed }) => {
  it('every lie of the 2 304 nights can be proven, and the way home stays lit', { timeout: 30_000 }, () => {
    const failed = NIGHTS.filter((night) => {
      const session = new Session(night, timed)
      proveDirectly(session, night)
      session.act(`partir_${honest(night)}`)
      return session.view().state.ending !== 'rentre'
    })
    expect(failed).toEqual([])
  })
})

describe('buying everything', () => {
  /** The prices as the game asks them: sources, questions that bring a phrase, one pair, the departure. */
  const total = (timed: boolean) => {
    const session = new Session(NIGHTS[0], timed)
    wait(session, 15)
    const wanted = [...SOURCES, ...Object.values(QUESTIONS), 'partir_leo']
    return session.view().options.filter(({ key }) => wanted.includes(key)).reduce((sum, { cost }) => sum + cost, CONFRONT_COST)
  }

  it.each(MODES)('is out of reach, timed: $timed', ({ timed }) => {
    expect(total(timed)).toBe(103)
    expect(total(timed)).toBeGreaterThan(new Session(NIGHTS[0], timed).view().state.battery)
  })
})
