/** A: Léo is real. B: Inès is real. */
export type Truth = 'A' | 'B'
export type Contact = 'leo' | 'ines'
export type CheckId = 'hist' | 'photo' | 'vocal' | 'carte' | 'appel'
export type Ending = 'arnaque' | 'rentre' | 'eteint' | 'vu'

export interface Night {
  truth: Truth
  /** The only clue that points the wrong way tonight. */
  wrong: CheckId
}

export interface GameState {
  night: Night
  timed: boolean
  battery: number
  /** Real seconds spent, only counted when timed. */
  elapsed: number
  eco: boolean
  checks: CheckId[]
  patience: Record<Contact, number>
  arrived: Record<Contact, boolean>
  ending: Ending | null
  /** Got home without a proof. */
  lucky: boolean
}

/** The only price that does not come from Ink. */
export const ECO_EXIT_COST = 4

const TIMED_BATTERY = 100
const UNTIMED_BATTERY = 60
const DRAIN_PER_SECOND = 0.35
const ECO_DRAIN_PER_SECOND = 0.15
/** 00:12: five real minutes after 23:47. */
const NIGHT_SECONDS = 300
const PATIENCE = 2

export function newGame(night: Night, timed: boolean): GameState {
  return {
    night,
    timed,
    battery: timed ? TIMED_BATTERY : UNTIMED_BATTERY,
    elapsed: 0,
    eco: false,
    checks: [],
    patience: { leo: PATIENCE, ines: PATIENCE },
    arrived: { leo: false, ines: false },
    ending: null,
    lucky: false,
  }
}

const other = (truth: Truth): Truth => (truth === 'A' ? 'B' : 'A')

export function pointsTo(night: Night, check: CheckId): Truth {
  return check === night.wrong ? other(night.truth) : night.truth
}

/** The truth shown by two agreeing clues. Only one clue can be wrong, so it holds. */
export function proof(s: GameState): Truth | null {
  const agreeing = (truth: Truth) => s.checks.filter((id) => pointsTo(s.night, id) === truth).length
  return (['A', 'B'] as const).find((truth) => agreeing(truth) >= 2) ?? null
}

export function canAfford(s: GameState, cost: number): boolean {
  return cost < s.battery
}

export function canCheck(s: GameState, id: CheckId, cost: number): boolean {
  if (s.ending || s.checks.includes(id) || !canAfford(s, cost)) return false
  if (s.timed && s.eco && id !== 'hist') return false
  // Calling is the one check that needs Léo to still be there.
  return !(id === 'appel' && s.patience.leo === 0)
}

export function canLeave(s: GameState, to: Contact): boolean {
  return !s.ending && s.arrived.leo && s.arrived.ines && s.patience[to] > 0
}

export function tick(s: GameState, seconds: number): GameState {
  if (s.ending || !s.timed) return s
  const drain = s.eco ? ECO_DRAIN_PER_SECOND : DRAIN_PER_SECOND
  const battery = Math.max(0, s.battery - drain * seconds)
  const elapsed = s.elapsed + seconds
  const over = battery === 0 || elapsed >= NIGHT_SECONDS
  return { ...s, battery, elapsed, ending: over ? 'vu' : null }
}

export function arrive(s: GameState, who: Contact): GameState {
  if (s.ending || s.arrived[who]) return s
  return { ...s, arrived: { ...s.arrived, [who]: true } }
}

export function spend(s: GameState, cost: number): GameState {
  if (s.ending || !canAfford(s, cost)) return s
  return { ...s, battery: s.battery - cost }
}

export function check(s: GameState, id: CheckId, cost: number): GameState {
  if (!canCheck(s, id, cost)) return s
  return { ...spend(s, cost), checks: [...s.checks, id] }
}

export function accuse(s: GameState, who: Contact, cost: number): GameState {
  if (s.ending || s.patience[who] === 0 || !canAfford(s, cost)) return s
  const patience = { ...s.patience, [who]: s.patience[who] - 1 }
  const alone = patience.leo === 0 && patience.ines === 0
  return { ...spend(s, cost), patience, ending: alone ? 'vu' : null }
}

export function toggleEco(s: GameState): GameState {
  if (s.ending) return s
  // Without a time limit, eco is only a display style.
  if (!s.eco || !s.timed) return { ...s, eco: !s.eco }
  if (!canAfford(s, ECO_EXIT_COST)) return s
  return { ...spend(s, ECO_EXIT_COST), eco: false }
}

/** Always allowed below the price: the battery then dies on the way. */
export function leave(s: GameState, to: Contact, cost: number): GameState {
  if (!canLeave(s, to)) return s
  const honest: Contact = s.night.truth === 'A' ? 'leo' : 'ines'
  const proven = proof(s) !== null
  let ending: Ending
  if (to !== honest) ending = 'arnaque'
  else if (s.battery >= cost) ending = 'rentre'
  else ending = proven ? 'eteint' : 'vu'
  return { ...s, battery: Math.max(0, s.battery - cost), ending, lucky: ending === 'rentre' && !proven }
}
