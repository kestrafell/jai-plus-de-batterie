import type { Night, PointId, WeightedNight } from '../episodes/types'

/** How the fact about a phrase stands: it fits, it is strange but true, or it contradicts the phrase. */
export type PointState = 'ok' | 'odd' | 'lie'

/** How many versions each joke has. */
export const FLAVOURS = 3

export function pointState(night: Night, point: PointId): PointState {
  if (night.lies.includes(point)) return 'lie'
  return night.odds.includes(point) ? 'odd' : 'ok'
}

/** Which of its two versions each phrase takes: every combination. */
export function allVersions(points: readonly PointId[]): Night['versions'][] {
  return Array.from({ length: 2 ** points.length }, (_, bits) =>
    Object.fromEntries(points.map((point, i) => [point, (bits >> i) & 1 ? 2 : 1])) as Night['versions'])
}

/** Every choice of some of these phrases, none and all included. */
export const allSubsets = (points: readonly PointId[]): PointId[][] =>
  points.reduce<PointId[][]>((subsets, point) => subsets.flatMap((subset) => [subset, [...subset, point]]), [[]])

/** One of these, as likely as its weight, then one number out of `count`, all as likely. Calls rng once. */
export function drawWeighted<T extends { weight: number }>(list: readonly T[], count: number, rng: () => number): { drawn: T; index: number } {
  const total = list.reduce((sum, { weight }) => sum + weight, 0)
  let left = rng() * total * count
  // The last one takes what rounding leaves.
  const drawn = list.find(({ weight }) => {
    if (left < weight * count) return true
    left -= weight * count
    return false
  }) ?? list[list.length - 1]
  return { drawn, index: Math.min(Math.floor(left / drawn.weight), count - 1) }
}

/** One of these nights, as likely as its weight, with one of the flavours, all as likely. Calls rng once. */
export function drawFrom(nights: readonly WeightedNight[], rng: () => number): Night {
  const { drawn, index } = drawWeighted(nights, FLAVOURS, rng)
  return withFlavour(drawn, index)
}

/** The night itself, without its weight in the list. */
export function withFlavour({ weight, ...night }: WeightedNight, flavour: number): Night {
  return { ...night, flavour }
}

/** Any flavour but this one, all as likely. */
export const otherFlavour = (flavour: number, rng: () => number): number =>
  (flavour + 1 + Math.floor(rng() * (FLAVOURS - 1))) % FLAVOURS
