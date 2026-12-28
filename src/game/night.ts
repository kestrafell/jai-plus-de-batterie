import type { Night, PointId } from '../episodes/types'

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

/** One of these nights with one of the flavours, all as likely, for one call of rng. */
export function drawFrom(nights: readonly Night[], rng: () => number): Night {
  const drawn = Math.floor(rng() * nights.length * FLAVOURS)
  return { ...nights[Math.floor(drawn / FLAVOURS)], flavour: drawn % FLAVOURS }
}
