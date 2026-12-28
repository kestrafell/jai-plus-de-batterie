import { FLAVOURS, allSubsets, withFlavour } from '../../game/night'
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

const NUMBERS = ['', '', '', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze']
/** The trams after the first one of the evening, and the minutes between two. */
const TRAMS = [[4, 20], [3, 30], [5, 20], [6, 15], [4, 30]]
const PROGRAMMES = [85, 110, 95, 125, 80, 100]
/** Of ten minutes each. */
const SONGS = [9, 12, 8, 11, 10]

/** Long enough to start before any wrong hour. Read from the real minute alone: a length says no more than the event itself. */
const pickAt = <T>(list: readonly T[], minute: number): T => list[(minute / STEP) % list.length]

const duration = (minutes: number) => `${Math.floor(minutes / HOUR)} h ${String(minutes % HOUR).padStart(2, '0')}`

/** What dates the event of each person, who hid the key just after it, or as it began. */
const EVENTS: Record<Contact, (hidden: number) => Record<string, string>> = {
  malo(hidden) {
    const [others, gap] = pickAt(TRAMS, hidden)
    return { tram_debut: clockTime(hidden - 2 - others * gap), tram_autres: NUMBERS[others], tram_ecart: String(gap) }
  },
  jeanne(hidden) {
    const songs = pickAt(SONGS, hidden)
    return { concert_debut: clockTime(hidden - songs * 10), concert_morceaux: NUMBERS[songs] }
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
      [`juste_${who}`]: clockTime(real[rank]),
      ...EVENTS[who](real[rank]),
    }))),
    weight,
  }
}

let nights: WeightedNight[] | undefined

/** Listed when first asked for: the game itself only needs one. */
export const allNights = (): WeightedNight[] => nights ??= CASES.flatMap((one) =>
  ORDERS.flatMap((order) => ODDS.map((odds) => nightOf(one, order, odds))))

/** The case first, by its weight, then the rest, all as likely, from what is left of the same number. */
export function drawNight(rng: () => number): Night {
  let left = rng() * CASES.reduce((sum, { weight }) => sum + weight, 0)
  const one = CASES.find(({ weight }) => {
    if (left < weight) return true
    left -= weight
    return false
  }) ?? CASES[CASES.length - 1]
  const rest = ORDERS.length * ODDS.length * FLAVOURS
  const index = Math.min(Math.floor((left / one.weight) * rest), rest - 1)
  const [order, odds] = [ORDERS[Math.floor(index / (ODDS.length * FLAVOURS))], ODDS[Math.floor(index / FLAVOURS) % ODDS.length]]
  return withFlavour(nightOf(one, order, odds), index % FLAVOURS)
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
