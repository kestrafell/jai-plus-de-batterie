import { FLAVOURS, allVersions, drawFrom, withFlavour } from '../../game/night'
import type { Night, WeightedNight } from '../types'

export const POINTS = ['L1', 'L2', 'L3', 'I1', 'I2', 'I3']
const LEO_POINTS = POINTS.slice(0, 3)
const INES_POINTS = POINTS.slice(3)

/** The 2 304 nights, all as likely: 2 liars, 3 lies, 2 odd details left, 3 for the other contact, 64 versions. */
export function allNights(): WeightedNight[] {
  const versions = allVersions(POINTS)
  return ['leo', 'ines'].flatMap((right) => {
    const [liar, honest] = right === 'leo' ? [INES_POINTS, LEO_POINTS] : [LEO_POINTS, INES_POINTS]
    return liar.flatMap((lie) =>
      liar.filter((point) => point !== lie).flatMap((oddLiar) =>
        honest.flatMap((oddHonest) =>
          versions.map((version) => ({ right, lies: [lie], odds: [oddLiar, oddHonest], versions: { ...version }, flavour: 0, weight: 1 })))))
  })
}

const NIGHTS = allNights()

export const drawNight = (rng: () => number): Night => drawFrom(NIGHTS, rng)

const codeOf = ({ right, lies, odds, versions }: Night): string =>
  [right === 'leo' ? 'A' : 'B', ...lies, ...odds, POINTS.map((point) => versions[point]).join('')].join('-')

/**
 * « B-L1-L3-I2-121212 »: who is real (A for Léo, B for Inès), the lie, the odd detail of
 * the liar, that of the other one, the versions. Then, if wanted, « -1 » or « -2 » for other jokes.
 */
export function parseNight(text: string): Night | undefined {
  const [, code, flavour = '0'] = /^(.+?-\d{6})(?:-(\d))?$/.exec(text) ?? []
  const night = NIGHTS.find((candidate) => codeOf(candidate) === code)
  return night && Number(flavour) < FLAVOURS ? withFlavour(night, Number(flavour)) : undefined
}
