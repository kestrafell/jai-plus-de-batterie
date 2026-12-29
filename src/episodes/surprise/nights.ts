import { FLAVOURS, drawWeighted } from '../../game/night'
import type { Contact, ExcuseId, Night, QuestionId, WeightedNight } from '../types'

/** What Inès asks, in order, and what the player can answer. */
export const EXCUSES: Record<QuestionId, ExcuseId[]> = {
  lieu: ['piscine', 'supermarche', 'bibliotheque'],
  bruit: ['tele', 'travaux', 'enfants'],
  retour: ['bus', 'velo', 'pied'],
}
const PLACES = EXCUSES.lieu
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

function nightOf({ lieu, bruit, retour }: Case, others: [PlanLine, PlanLine], unsent: ExcuseId): Night {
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
      photo_lieu: onPhoto,
      message_lieu: inMessages,
      message_retour: retour[1],
      vocal_bruit: bruit[1],
      ...Object.fromEntries(PLACES.flatMap((other, i) => [[`plan_${other}_bruit`, lines[i][0]], [`plan_${other}_retour`, lines[i][1]]])),
      jamais: unsent,
    },
    truth: { lieu: place, bruit: bruit[0], retour: retour[0] },
  }
}

let nights: WeightedNight[] | undefined

/** Listed when first asked for: the game itself only needs one. */
export const allNights = (): WeightedNight[] => nights ??= CASES.flatMap((one) =>
  OTHER_LINES.flatMap((others) => ALL.map((unsent) => ({ ...nightOf(one, others, unsent), weight: 1 }))))

const WEIGHTED_CASES = CASES.map((one) => ({ one, weight: 1 }))

export function drawNight(rng: () => number): Night {
  const { drawn, index } = drawWeighted(WEIGHTED_CASES, OTHER_LINES.length * ALL.length * FLAVOURS, rng)
  const rest = Math.floor(index / FLAVOURS)
  return { ...nightOf(drawn.one, OTHER_LINES[Math.floor(rest / ALL.length)], ALL[rest % ALL.length]), flavour: index % FLAVOURS }
}

/** The fact that contradicts each excuse that does not hold. On the map, only the line of the place that holds counts. */
export function against({ values = {}, truth = {} }: Night): Record<ExcuseId, string> {
  const facts = ['photo_lieu', 'message_lieu', 'vocal_bruit', `plan_${truth.lieu}_bruit`, 'message_retour', `plan_${truth.lieu}_retour`]
  return Object.fromEntries(facts.map((fact) => [values[fact], fact]))
}

/** Whether these three are the three answers to one question. */
const isOrder = (order: ExcuseId[], excuses: ExcuseId[]): order is Order =>
  order.length === 3 && excuses.every((excuse) => order.includes(excuse))

/**
 * « surprise-bibliotheque.piscine.supermarche-travaux.tele.enfants-pied.bus.velo-tele.bus-enfants.pied-piscine »: for the
 * place, the noise and the way back, what holds, then what its first and its second source rule out. Then what the
 * map rules out in the two other places, in the order swimming pool, supermarket, library. Then what the unsent message
 * is about. Then, if wanted, « -1 » or « -2 » for other jokes.
 */
export function parseNight(text: string): Night | undefined {
  const [id, ...parts] = text.split('-')
  if (id !== 'surprise' || parts.length < 6 || parts.length > 7) return undefined
  const [lieu, bruit, retour, one, other] = parts.slice(0, 5).map((part) => part.split('.'))
  const [unsent, flavour = '0'] = parts.slice(5)
  const lineOf = (words: string[]) => PLAN_LINES.find((line) => line.join('.') === words.join('.'))
  const lines = [lineOf(one), lineOf(other)]
  if (!isOrder(lieu, EXCUSES.lieu) || !isOrder(bruit, EXCUSES.bruit) || !isOrder(retour, EXCUSES.retour)) return undefined
  if (!lines[0] || !lines[1] || !ALL.includes(unsent) || !/^[0-2]$/.test(flavour)) return undefined
  return { ...nightOf({ lieu, bruit, retour }, [lines[0], lines[1]], unsent), flavour: Number(flavour) }
}
