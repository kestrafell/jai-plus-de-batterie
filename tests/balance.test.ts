import { describe, expect, it } from 'vitest'
import { drawNight } from '../src/game/night'
import {
  accuse, arrive, check, leave, newGame, pointsTo, proof, spend, tick,
  type CheckId, type Contact, type Ending, type GameState, type Night, type Truth,
} from '../src/game/rules'
import { Story, type Thread } from '../src/story/story'

const CHECKS: CheckId[] = ['hist', 'photo', 'vocal', 'carte', 'appel']
const THREADS: Thread[] = ['leo', 'ines', 'actions']
const MODES = [{ timed: true }, { timed: false }]

/** The ten possible nights, each with its exact probability. */
const WRONG_ODDS: Record<CheckId, number> = { hist: 0.4, photo: 0.2, vocal: 0.2, carte: 0.1, appel: 0.1 }
const NIGHTS = (['A', 'B'] as const).flatMap((truth) =>
  CHECKS.map((wrong) => ({ night: { truth, wrong } as Night, odds: 0.5 * WRONG_ODDS[wrong] })))

const honest = (truth: Truth): Contact => (truth === 'A' ? 'leo' : 'ines')
const liar = (truth: Truth): Contact => (truth === 'A' ? 'ines' : 'leo')

/** A night under way: both contacts have arrived, and the story remembers the used choices. */
class Game {
  readonly story: Story
  state: GameState

  constructor(night: Night, timed: boolean) {
    this.story = new Story(night)
    this.state = arrive(arrive(newGame(night, timed), 'leo'), 'ines')
  }

  /** Takes one choice by its key, at the price Ink gives it. Throws if it is not allowed. */
  act(key: string): void {
    for (const thread of THREADS) {
      const option = this.story.options(thread).find((candidate) => candidate.key === key)
      if (!option) continue
      const { action, cost } = option
      const before = this.state
      switch (action.kind) {
        case 'check': this.state = check(before, action.id, cost); break
        case 'accuse': this.state = accuse(before, action.to, cost); break
        case 'leave': this.state = leave(before, action.to, cost); break
        default: this.state = spend(before, cost)
      }
      if (this.state === before) throw new Error(`"${key}" is refused`)
      this.story.choose(thread, key)
      return
    }
    throw new Error(`"${key}" is not offered`)
  }

  wait(seconds: number): void {
    this.state = tick(this.state, seconds)
  }
}

/** Does its checks, then says where to go. */
type Strategy = (game: Game) => Contact

const leaveBlind: Strategy = () => 'leo'

const follow = (id: CheckId): Strategy => (game) => {
  game.act(id)
  // With one clue there is no proof yet: go where that clue points.
  return honest(pointsTo(game.state.night, id))
}

const untilProof = (trio: CheckId[]): Strategy => (game) => {
  for (const id of trio) {
    game.act(id)
    if (proof(game.state)) break
  }
  const truth = proof(game.state)
  if (!truth) throw new Error(`No proof from ${trio.join(', ')}`)
  return honest(truth)
}

/** Probability of getting home. */
function win(strategy: Strategy, { timed = true, seconds = 0 } = {}): number {
  return NIGHTS.reduce((total, { night, odds }) => {
    const game = new Game(night, timed)
    const to = strategy(game)
    game.wait(seconds)
    if (!game.state.ending) game.act(`partir_${to}`)
    const home = game.state.ending === 'rentre' || game.state.ending === 'eteint'
    return total + (home ? odds : 0)
  }, 0)
}

const allTrios = CHECKS.flatMap((a, i) =>
  CHECKS.slice(i + 1).flatMap((b, j) => CHECKS.slice(i + j + 2).map((c) => [a, b, c])))

describe('the draw', () => {
  it('gives each of the ten nights the odds used here', () => {
    // An even grid over the two rng calls of drawNight.
    const STEPS = 100
    const counts = new Map<string, number>()
    for (let i = 0; i < STEPS; i++) {
      for (let j = 0; j < STEPS; j++) {
        const rolls = [(i + 0.5) / STEPS, (j + 0.5) / STEPS]
        const { truth, wrong } = drawNight(() => rolls.shift()!)
        counts.set(truth + wrong, (counts.get(truth + wrong) ?? 0) + 1)
      }
    }
    expect(counts.size).toBe(NIGHTS.length)
    for (const { night, odds } of NIGHTS) {
      expect(counts.get(night.truth + night.wrong)! / STEPS ** 2).toBeCloseTo(odds, 10)
    }
    expect(NIGHTS.reduce((total, { odds }) => total + odds, 0)).toBeCloseTo(1, 10)
  })
})

describe.each(MODES)('balance, timed: $timed', ({ timed }) => {
  it('is a coin toss without any check', () => {
    expect(win(leaveBlind, { timed })).toBeCloseTo(0.5)
  })

  it('is little better with the history alone', () => {
    expect(win(follow('hist'), { timed })).toBeCloseTo(0.6)
  })

  it.each(CHECKS)('never makes %s alone safe', (id) => {
    expect(win(follow(id), { timed })).toBeLessThanOrEqual(0.9 + 1e-9)
  })
})

describe('proof', () => {
  it('has ten trios to try', () => {
    expect(allTrios).toHaveLength(10)
  })

  it.each(allTrios)('always gets home with %s, %s, %s within a minute', (...trio) => {
    expect(win(untilProof(trio), { timed: true, seconds: 60 })).toBeCloseTo(1)
  })

  it.each(allTrios)('always gets home with %s, %s, %s without a time limit', (...trio) => {
    expect(win(untilProof(trio), { timed: false })).toBeCloseTo(1)
  })

  it('leaves time to think with the cheap trio', () => {
    expect(win(untilProof(['hist', 'photo', 'vocal']), { timed: true, seconds: 150 })).toBeCloseTo(1)
  })

  it('always gets home without a time limit', () => {
    expect(win(untilProof(['hist', 'photo', 'vocal']), { timed: false })).toBeCloseTo(1)
  })

  // 'eteint' also counts as a win, so win() alone would not notice an exit nobody can afford.
  describe.each(MODES)('with the cheap trio, timed: $timed', ({ timed }) => {
    it.each(NIGHTS.map(({ night }) => night))('arrives screen on, night $truth, $wrong wrong', (night) => {
      const game = new Game(night, timed)
      const to = untilProof(['hist', 'photo', 'vocal'])(game)
      game.wait(timed ? 150 : 0)
      game.act(`partir_${to}`)
      expect(game.state.ending).toBe('rentre')
    })
  })
})

type Script = (game: Game, truth: Truth) => void

const buyProof: Script = (game) => ['hist', 'photo', 'vocal'].forEach((key) => game.act(key))

/** One explicit way to each ending, in each mode. */
function scripts(timed: boolean): Record<Ending, Script> {
  return {
    arnaque: (game, truth) => game.act(`partir_${liar(truth)}`),
    rentre: (game, truth) => game.act(`partir_${honest(truth)}`),
    // Proven, then too low to arrive with the screen still on.
    eteint: (game, truth) => {
      buyProof(game, truth)
      if (timed) game.wait(200)
      else ['leo_ou', 'leo_attends', 'leo_sans_moi', 'ines_numero'].forEach((key) => game.act(key))
      game.act(`partir_${honest(truth)}`)
    },
    // Both contacts give up.
    vu: (game) => ['leo_prouve', 'leo_pas_leo', 'ines_robot', 'ines_arnaque'].forEach((key) => game.act(key)),
  }
}

describe.each(MODES)('endings, timed: $timed', ({ timed }) => {
  it.each(NIGHTS.map(({ night }) => night))('reaches all four on night $truth, $wrong wrong', (night) => {
    for (const [ending, script] of Object.entries(scripts(timed))) {
      const game = new Game(night, timed)
      script(game, night.truth)
      expect(game.state.ending).toBe(ending)
    }
  })
})
