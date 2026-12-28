import { FLAVOURS, allVersions, drawFrom, withFlavour } from '../../game/night'
import type { Contact, Night, PointId, WeightedNight } from '../types'

/** What each person says: about their own offer, about someone else's, about themselves. */
export const PHRASES: Record<Contact, [own: PointId, witness: PointId, personal: PointId]> = {
  zoe: ['TZ', 'VZ', 'PZ'],
  karim: ['VK', 'NK', 'PK'],
  info: ['NF', 'TF', 'PF'],
}

/** What is true tonight, each in two versions: the tents, the car, the shuttle, then what only one person tells. */
const TRUTHS = ['T', 'V', 'N', 'PZ', 'PK', 'PF']

/** The truth each phrase is about. */
const truthOf = (point: PointId): string => (point.startsWith('P') ? point : point[0])

const CONTACTS = Object.keys(PHRASES)
const POINTS = CONTACTS.flatMap((who) => PHRASES[who])
const PERSONAL = CONTACTS.map((who) => PHRASES[who][2])

/** A false phrase takes the other version. */
const told = (truth: 1 | 2, isFalse: boolean): 1 | 2 => (isFalse === (truth === 1) ? 2 : 1)

const allSubsets = (points: PointId[]): PointId[][] =>
  points.reduce<PointId[][]>((subsets, point) => subsets.flatMap((subset) => [subset, [...subset, point]]), [[]])

const LETTERS: Record<Contact, string> = { zoe: 'Z', karim: 'K', info: 'F' }

interface Coded {
  code: string
  night: WeightedNight
}

/**
 * Who is there (3), the false phrase of each of the others (9), what is true (64): all as likely.
 * Then the true personal phrases that look strange, which makes 9 600 nights.
 *
 * The one who is there always has a true personal phrase, the others two times in three. To be strange as
 * often whoever is there, it is so one time in three for the first, one time in two for the others.
 */
function listNights(): Coded[] {
  return CONTACTS.flatMap((right) => {
    const [first, second] = CONTACTS.filter((who) => who !== right)
    return PHRASES[first].flatMap((one) => PHRASES[second].flatMap((other) => {
      const lies = [one, other]
      const honest = PERSONAL.filter((point) => !lies.includes(point))
      const strange = allSubsets(honest)
      return allVersions(TRUTHS).flatMap((truths) => strange.map((odds) => ({
        code: ['festival', LETTERS[right], ...lies, odds.join('.') || '0', TRUTHS.map((truth) => truths[truth]).join('')].join('-'),
        night: {
          right, lies, odds,
          versions: Object.fromEntries(POINTS.map((point) => [point, told(truths[truthOf(point)], lies.includes(point))])),
          flavour: 0,
          weight: (odds.includes(PHRASES[right][2]) ? 1 : 2) * 2 ** (3 - honest.length),
        },
      })))
    }))
  })
}

const CODED = listNights()
const NIGHTS = CODED.map(({ night }) => night)
const BY_CODE = new Map(CODED.map(({ code, night }) => [code, night]))

export const allNights = (): WeightedNight[] => NIGHTS

export const drawNight = (rng: () => number): Night => drawFrom(NIGHTS, rng)

/**
 * « festival-Z-VK-NF-PZ.PK-121212 »: who is there (Z for Zoé, K for Karim, F for Info Festival), the false
 * phrases of the two others in the order Zoé, Karim, Info Festival, the strange true phrases (0 for none),
 * then what is true about the tents, the car, the shuttle, and each personal phrase. Then, if wanted,
 * « -1 » or « -2 » for other jokes.
 */
export function parseNight(text: string): Night | undefined {
  const [, code, flavour = '0'] = /^(.+?-[12]{6})(?:-(\d))?$/.exec(text) ?? []
  const night = BY_CODE.get(code)
  return night && Number(flavour) < FLAVOURS ? withFlavour(night, Number(flavour)) : undefined
}
