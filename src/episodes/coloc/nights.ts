import { FLAVOURS, allSubsets, drawWeighted, withFlavour } from '../../game/night'
import { clockTime } from '../../game/clock'
import type { Contact, Night, PointId, WeightedNight } from '../types'

const HOUR = 60
/** Nobody hides the key outside these hours, by any clock: before midnight, and before the player writes. */
const EVENING = { start: 19 * HOUR + 30, end: 23 * HOUR + 40 }
/** Minutes between two starts, and between all the hours of the night. */
const STEP = 10

/** The minutes from the first hour to the second, then to the third. Less than an hour in all, or the error would never change the order. */
const GAPS = [[10, 20], [20, 10], [20, 30], [30, 20]]

/** How likely each error is, for the phone that gives the first hour, the second, the third. */
const WEIGHTS = { behind: [3, 3, 2], ahead: [2, 2, 3] }

/** What each person says: the moment they hid the key, then something else. */
export const PHRASES: Record<Contact, [hidden: PointId, other: PointId]> = {
  malo: ['HM', 'OM'],
  jeanne: ['HJ', 'OJ'],
  idriss: ['HI', 'OI'],
}
const CONTACTS = Object.keys(PHRASES)
const POINTS = CONTACTS.flatMap((who) => PHRASES[who])

/** Three hours and an error. Who gives which hour is drawn apart. */
interface Case {
  /** What the phones showed, in minutes after midnight, the earliest first. */
  shown: number[]
  /** Which of them is wrong: 0 for the first. */
  wrong: number
  /** What to add to it: an hour when the phone is behind, minus an hour when it is ahead. */
  error: number
  weight: number
}

/**
 * The same three hours come once with a phone behind and, an hour later, with a phone ahead. So the wrong
 * phone shows any hour about as often as the others, and what it dates falls at any hour about as often too.
 */
function listCases(): Case[] {
  return GAPS.flatMap(([first, second]) => {
    const last = EVENING.end - HOUR - first - second
    const starts = Array.from({ length: Math.floor((last - EVENING.start) / STEP) + 1 }, (_, i) => EVENING.start + i * STEP)
    return starts.flatMap((start) => [0, 1, 2].flatMap((wrong) => {
      const shown = [start, start + first, start + first + second]
      return [
        { shown, wrong, error: HOUR, weight: WEIGHTS.behind[wrong] },
        { shown: shown.map((minute) => minute + HOUR), wrong, error: -HOUR, weight: WEIGHTS.ahead[wrong] },
      ]
    }))
  })
}

const CASES = listCases()
/** Who gives the first hour, the second, the third. */
const ORDERS = CONTACTS.flatMap((first) => CONTACTS.filter((who) => who !== first)
  .map((second) => [first, second, CONTACTS.find((who) => who !== first && who !== second)!]))
/** Each of the other details is strange one time in two, whatever the rest. */
const ODDS = allSubsets(CONTACTS.map((who) => PHRASES[who][1]))

/** Minutes from the first tram to the last. */
const TRAMS = [110, 150, 80, 170, 100, 180, 120, 160, 90, 140]
const PROGRAMMES = [145, 95, 155, 115, 175, 85, 165, 105]
/** How many, and the minutes of each: products that anyone does in their head. */
const SONGS: [count: string, each: string, minutes: number][] = [
  ['six', 'vingt', 120], ['neuf', 'dix', 90], ['cinq', 'trente', 150], ['huit', 'dix', 80], ['huit', 'vingt', 160],
  ['cinq', 'vingt', 100], ['neuf', 'vingt', 180], ['onze', 'dix', 110], ['sept', 'vingt', 140],
]

/**
 * How long the event of this real minute lasted: read from it alone, a length says no more than the event itself.
 * From 80 minutes, so that it starts before any wrong hour, to 180, so that the time from the start to the hour
 * announced does not give the wrong phone away: half of the lengths are an hour more than the other half.
 * The lists begin with what still starts after 17:00.
 */
const pickAt = <T>(list: readonly T[], minute: number): T => list[((minute - EVENING.start) / STEP) % list.length]

/** « 1 h 25 », and « 2 h »: with « 00 », it would look like a time of day. */
const duration = (minutes: number) =>
  `${Math.floor(minutes / HOUR)} h${minutes % HOUR === 0 ? '' : ` ${String(minutes % HOUR).padStart(2, '0')}`}`

/** What dates the event of each person, who hid the key just after it, or as it began. */
const EVENTS: Record<Contact, (hidden: number) => Record<string, string>> = {
  malo(hidden) {
    const length = pickAt(TRAMS, hidden)
    return { tram_debut: clockTime(hidden - 2 - length), tram_duree: duration(length) }
  },
  jeanne(hidden) {
    const [count, each, length] = pickAt(SONGS, hidden)
    return { concert_debut: clockTime(hidden - length), concert_morceaux: count, concert_minutes: each }
  },
  idriss(hidden) {
    const length = pickAt(PROGRAMMES, hidden)
    return { machine_debut: clockTime(hidden - 5 - length), machine_duree: duration(length) }
  },
}

function nightOf({ shown, wrong, error, weight }: Case, order: Contact[], odds: PointId[]): WeightedNight {
  const real = shown.map((minute, rank) => (rank === wrong ? minute + error : minute))
  const latest = real.indexOf(Math.max(...real))
  return {
    right: order[latest],
    lies: [PHRASES[order[wrong]][0]],
    odds,
    versions: Object.fromEntries(POINTS.map((point) => [point, 1])),
    flavour: 0,
    values: Object.assign({}, ...order.map((who, rank) => ({
      [`heure_${who}`]: clockTime(shown[rank]),
      ...EVENTS[who](real[rank]),
    }))),
    truth: Object.fromEntries(order.map((who, rank) => [who, clockTime(real[rank])])),
    weight,
  }
}

let nights: WeightedNight[] | undefined

/** Listed when first asked for: the game itself only needs one. */
export const allNights = (): WeightedNight[] => nights ??= CASES.flatMap((one) =>
  ORDERS.flatMap((order) => ODDS.map((odds) => nightOf(one, order, odds))))

/** The case by its weight, then the rest, all as likely. */
export function drawNight(rng: () => number): Night {
  const { drawn, index } = drawWeighted(CASES, ORDERS.length * ODDS.length * FLAVOURS, rng)
  const [order, odds] = [ORDERS[Math.floor(index / (ODDS.length * FLAVOURS))], ODDS[Math.floor(index / FLAVOURS) % ODDS.length]]
  return withFlavour(nightOf(drawn, order, odds), index % FLAVOURS)
}

const LETTERS: Record<string, Contact> = { M: 'malo', J: 'jeanne', I: 'idriss' }

/**
 * « coloc-2210-2150-2220-J-avance-OM.OI »: the hours that Malo, Jeanne and Idriss announce, whose phone is wrong
 * (M, J or I), « avance » or « retard », then the strange true details (0 for none). Then, if wanted, « -1 » or
 * « -2 » for other jokes.
 */
export function parseNight(text: string): Night | undefined {
  const [, malo, jeanne, idriss, letter, way, strange, flavour = '0'] =
    /^coloc-(\d{4})-(\d{4})-(\d{4})-([MJI])-(avance|retard)-([A-Z.]+|0)(?:-(\d))?$/.exec(text) ?? []
  if (!letter || Number(flavour) >= FLAVOURS) return undefined
  const told: Record<Contact, number> = Object.fromEntries(Object.entries({ malo, jeanne, idriss })
    .map(([who, digits]) => [who, Number(digits.slice(0, 2)) * HOUR + Number(digits.slice(2))]))
  const order = [...CONTACTS].sort((one, other) => told[one] - told[other])
  const wrong = order.indexOf(LETTERS[letter])
  const one = CASES.find(({ shown, wrong: rank, error }) =>
    rank === wrong && error === (way === 'retard' ? HOUR : -HOUR) && shown.every((minute, i) => minute === told[order[i]]))
  const odds = ODDS.find((points) => (points.join('.') || '0') === strange)
  return one && odds && withFlavour(nightOf(one, order, odds), Number(flavour))
}
