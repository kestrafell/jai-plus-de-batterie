import { FLAVOURS, drawWeighted } from '../../game/night'
import type { Contact, ExcuseId, Night, QuestionId, WeightedNight } from '../types'

/** What Inès asks, in order, and what the player can answer. */
export const EXCUSES: Record<QuestionId, ExcuseId[]> = {
  lieu: ['piscine', 'supermarche', 'bibliotheque'],
  bruit: ['tele', 'enfants', 'chorale'],
  retour: ['bus', 'velo', 'pied'],
}
const PLACES = EXCUSES.lieu
/** What the only door of each place faces. Inès sits in front of one, Zoé says she is in front of another. */
export const LANDMARKS = ['poste', 'cinema', 'fontaine']
const ALL = Object.values(EXCUSES).flat()

/** Who asks, and the only one to tell to come up. */
const INES: Contact = 'ines'

/** The answers to one question: the one that holds, the one its first source rules out, then the one its second source does. */
type Order = [holds: ExcuseId, first: ExcuseId, second: ExcuseId]

/** Photo then messages for the place, recording then map for the noise, messages then map for the way back. */
interface Case { lieu: Order; bruit: Order; retour: Order }

const ordersOf = (excuses: ExcuseId[]): Order[] => excuses.flatMap((holds) => excuses.filter((excuse) => excuse !== holds)
  .map((first): Order => [holds, first, excuses.find((excuse) => excuse !== holds && excuse !== first)!]))

/** Every question by itself: 6 × 6 × 6, all as likely. */
const CASES: Case[] = ordersOf(EXCUSES.lieu).flatMap((lieu) =>
  ordersOf(EXCUSES.bruit).flatMap((bruit) => ordersOf(EXCUSES.retour).map((retour) => ({ lieu, bruit, retour }))))

/** What the map rules out in one place: a noise and a way back. */
type PlanLine = [noise: ExcuseId, way: ExcuseId]
const PLAN_LINES: PlanLine[] = EXCUSES.bruit.flatMap((noise) => EXCUSES.retour.map((way): PlanLine => [noise, way]))
/** The map for the two places that do not hold, in the order of the places. Drawn without looking at anything else. */
const OTHER_LINES = PLAN_LINES.flatMap((one) => PLAN_LINES.map((other): [PlanLine, PlanLine] => [one, other]))

/**
 * One coin for each line of the map, the noise then the way back of each place: which of the two other excuses it also
 * names, and allows. Every way comes as often with anything else, so an excuse named or not named says nothing.
 */
const COINS: number[][] = Array.from({ length: 64 }, (_, i) => [32, 16, 8, 4, 2, 1].map((bit) => (i & bit ? 1 : 0)))
const allowedBy = (coin: number, excuses: ExcuseId[], ruledOut: ExcuseId) => excuses.filter((excuse) => excuse !== ruledOut)[coin]

/** Which landmark each place faces, in the order of the places: every way, whatever holds. */
const DOORS = ordersOf(LANDMARKS)

function nightOf({ lieu, bruit, retour }: Case, others: [PlanLine, PlanLine], doors: string[], coins: number[], unsent: ExcuseId): Night {
  const [place, onPhoto, inMessages] = lieu
  const left = PLACES.filter((other) => other !== place)
  const lines = PLACES.map((other) => (other === place ? [bruit[2], retour[2]] : others[left.indexOf(other)]))
  return {
    right: INES,
    lies: [],
    odds: [],
    versions: {},
    flavour: 0,
    values: {
      photo_repere: doors[PLACES.indexOf(onPhoto)],
      message_repere: doors[PLACES.indexOf(inMessages)],
      message_retour: retour[1],
      vocal_bruit: bruit[1],
      ...Object.fromEntries(PLACES.flatMap((other, i) => [
        [`plan_${other}_porte`, doors[i]], [`plan_${other}_bruit`, lines[i][0]], [`plan_${other}_retour`, lines[i][1]],
        [`permis_${other}_bruit`, allowedBy(coins[2 * i], EXCUSES.bruit, lines[i][0])],
        [`permis_${other}_retour`, allowedBy(coins[2 * i + 1], EXCUSES.retour, lines[i][1])],
      ])),
      jamais: unsent,
    },
    truth: { lieu: place, bruit: bruit[0], retour: retour[0] },
  }
}

/** The coins of a listed night: always the same ones, but with no pattern. */
function tossed(night: number): number[] {
  let bits = Math.imul(night + 1, 0x9e3779b1)
  bits = Math.imul(bits ^ (bits >>> 15), 0x85ebca6b)
  bits = Math.imul(bits ^ (bits >>> 13), 0xc2b2ae35)
  return COINS[(bits ^ (bits >>> 16)) & 63]
}

let nights: WeightedNight[] | undefined

/**
 * Listed when first asked for: the game itself only needs one. With every unsent message and every toss of the coins, there
 * would be sixty million, so each night is listed once with one of each. The nine messages take turns: each comes as often
 * with any case, any doors, and any line of either other place. That ties them to the two other lines taken together, but
 * only in this list: `drawNight` draws the message and the coins apart from all the rest.
 */
export const allNights = (): WeightedNight[] => nights ??= CASES.flatMap((one, c) => DOORS.flatMap((doors, d) =>
  OTHER_LINES.map((others, i) => {
    const turn = Math.floor(i / PLAN_LINES.length) + (i % PLAN_LINES.length)
    const coins = tossed((c * DOORS.length + d) * OTHER_LINES.length + i)
    return { ...nightOf(one, others, doors, coins, ALL[turn % ALL.length]), weight: 1 }
  })))

const WEIGHTED_CASES = CASES.map((one) => ({ one, weight: 1 }))

export function drawNight(rng: () => number): Night {
  const { drawn, index } = drawWeighted(WEIGHTED_CASES, OTHER_LINES.length * DOORS.length * COINS.length * ALL.length * FLAVOURS, rng)
  const rest = Math.floor(index / FLAVOURS)
  const toss = Math.floor(rest / ALL.length)
  const map = Math.floor(toss / COINS.length)
  return {
    ...nightOf(drawn.one, OTHER_LINES[Math.floor(map / DOORS.length)], DOORS[map % DOORS.length], COINS[toss % COINS.length], ALL[rest % ALL.length]),
    flavour: index % FLAVOURS,
  }
}

/**
 * What contradicts each excuse that does not hold. A place takes two facts: who watches a landmark, and which door faces it.
 * On the map, only the line of the place that holds counts for the noise and the way back.
 */
export function against({ values = {}, truth = {} }: Night): Record<ExcuseId, string[]> {
  const facing = (landmark: string) => PLACES.find((place) => values[`plan_${place}_porte`] === landmark)!
  const places = ['photo_repere', 'message_repere'].map((fact) => [fact, facing(values[fact])])
  const others = ['vocal_bruit', `plan_${truth.lieu}_bruit`, 'message_retour', `plan_${truth.lieu}_retour`]
  return Object.fromEntries([
    ...places.map(([fact, place]) => [place, [fact, `plan_${place}_porte`]]),
    ...others.map((fact) => [values[fact], [fact]]),
  ])
}

/** What held. For the end only: before it, nothing may ask. */
export const holds = ({ truth = {} }: Night): Record<QuestionId, ExcuseId> => truth

/** Whether these three are those of the list, in any order. */
const isOrder = (order: string[], list: string[]): order is Order =>
  order.length === 3 && list.every((item) => order.includes(item))

/**
 * « surprise-bibliotheque.piscine.supermarche-chorale.tele.enfants-pied.bus.velo-tele.bus-enfants.pied-poste.cinema.fontaine-121122-piscine »:
 * for the place, the noise and the way back, what holds, then what its first and its second source rule out. Then what the
 * map rules out in the two other places, in the order swimming pool, supermarket, library, and what the door of each of the
 * three faces, in the same order. Then, for the noise and the way back of each, which of the two other excuses its line allows: 1 for
 * the first, 2 for the second. Then what the unsent message is about. Then, if wanted, « -1 » or « -2 » for other jokes.
 */
export function parseNight(text: string): Night | undefined {
  const [id, ...parts] = text.split('-')
  if (id !== 'surprise' || parts.length < 8 || parts.length > 9) return undefined
  const [lieu, bruit, retour, one, other, doors] = parts.slice(0, 6).map((part) => part.split('.'))
  const [coins, unsent, flavour = '0'] = parts.slice(6)
  const lineOf = (words: string[]) => PLAN_LINES.find((line) => line.join('.') === words.join('.'))
  const lines = [lineOf(one), lineOf(other)]
  if (!isOrder(lieu, EXCUSES.lieu) || !isOrder(bruit, EXCUSES.bruit) || !isOrder(retour, EXCUSES.retour)) return undefined
  if (!lines[0] || !lines[1] || !isOrder(doors, LANDMARKS) || !/^[12]{6}$/.test(coins) || !ALL.includes(unsent) || !/^[0-2]$/.test(flavour)) return undefined
  return { ...nightOf({ lieu, bruit, retour }, [lines[0], lines[1]], doors, [...coins].map((side) => Number(side) - 1), unsent), flavour: Number(flavour) }
}
