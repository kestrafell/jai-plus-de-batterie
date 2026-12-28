import type { CheckId, Night } from './rules'

// Upper bound of each clue's share of the draw: 40, 20, 20, 10 and 10 %.
const WRONG_CLUE_BOUNDS: [number, CheckId][] = [
  [0.4, 'hist'],
  [0.6, 'photo'],
  [0.8, 'vocal'],
  [0.9, 'carte'],
  [1, 'appel'],
]

/** Calls rng twice: once for the truth, once for the wrong clue. */
export function drawNight(rng: () => number): Night {
  const truth = rng() < 0.5 ? 'A' : 'B'
  const roll = rng()
  const [, wrong] = WRONG_CLUE_BOUNDS.find(([bound]) => roll < bound)!
  return { truth, wrong }
}
