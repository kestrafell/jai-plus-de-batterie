import type { Night, PointId, PointState, Truth } from './rules'

const LEO_POINTS = ['L1', 'L2', 'L3'] as const
const INES_POINTS = ['I1', 'I2', 'I3'] as const
export const POINTS: readonly PointId[] = [...LEO_POINTS, ...INES_POINTS]

export function pointState(night: Night, point: PointId): PointState {
  if (point === night.lie) return 'lie'
  return point === night.oddLiar || point === night.oddHonest ? 'odd' : 'ok'
}

/** Which of its two versions each phrase takes: the 64 combinations. */
function allVersions(): Night['versions'][] {
  return Array.from({ length: 2 ** POINTS.length }, (_, bits) =>
    Object.fromEntries(POINTS.map((point, i) => [point, (bits >> i) & 1 ? 2 : 1])) as Night['versions'])
}

/** The 2 304 nights: 2 liars, 3 lies, 2 odd details left, 3 for the other contact, 64 versions. */
export function allNights(): Night[] {
  const versions = allVersions()
  return (['A', 'B'] as const).flatMap((truth: Truth) => {
    const [liar, honest] = truth === 'A' ? [INES_POINTS, LEO_POINTS] : [LEO_POINTS, INES_POINTS]
    return liar.flatMap((lie) =>
      liar.filter((point) => point !== lie).flatMap((oddLiar) =>
        honest.flatMap((oddHonest) =>
          versions.map((version) => ({ truth, lie, oddLiar, oddHonest, versions: { ...version } })))))
  })
}

const NIGHTS = allNights()

/** Calls rng once. Every night is as likely as the others. */
export function drawNight(rng: () => number): Night {
  return NIGHTS[Math.floor(rng() * NIGHTS.length)]
}
