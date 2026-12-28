/** The players of night 2 who never judge a fact, and how often they may succeed. */
import type { Contact, Night, PointId } from '../../src/episodes/types'
import { festival } from '../../src/episodes/festival'
import { answerTo } from '../../src/game/rules'
import type { Session } from '../../src/game/session'
import { matchingPlanner, questionsOf, wait } from '../players'

/** Told by two people: they contradict each other when only one is wrong. */
const SHARED: [PointId, PointId][] = [['TZ', 'TF'], ['VK', 'VZ'], ['NF', 'NK']]
const { points, facts, contacts } = festival
const speakerOf = (point: PointId): Contact => points[point].speaker
const sourceOf = (point: PointId) => facts[points[point].lyingFact].source

/** Every phrase with the fact of its subject, without judging. */
export const matcher = (order: string[]) => matchingPlanner(order)

/** Every way for two people to have one false phrase each: 27, all as likely. */
const LIES = Object.keys(points).flatMap((one, i, all) =>
  all.slice(i + 1).filter((other) => speakerOf(other) !== speakerOf(one)).map((other) => [one, other]))

/** What reading the conversations and the answers leaves possible. */
interface Known {
  /** Which subjects are in dispute. Absent until both people have told theirs. */
  disputes: Map<[PointId, PointId], boolean>
  answers: Map<PointId, boolean>
}

const possible = ({ disputes, answers }: Known): PointId[][] => LIES.filter((lies) =>
  [...disputes].every(([[one, other], isDisputed]) => (lies.includes(one) !== lies.includes(other)) === isDisputed)
  && [...answers].every(([point, isFalse]) => lies.includes(point) === isFalse))

const absentIn = (lies: PointId[]) => lies.map(speakerOf)

/**
 * Hears both sides of each subject, then plays the best odds: disputes, answers and elimination say which
 * phrases may be false. Never judges a fact, never takes a dodge for something else, wastes nothing.
 * Two accusations for two lies: one miss and the full proof is lost, so the likeliest pair is the best choice.
 */
export function disputePlayer(session: Session, night: Night, rng: () => number): void {
  const { byPoint } = questionsOf(festival)
  const known: Known = { disputes: new Map(), answers: new Map() }
  let read = 0
  const readAll = (thinking: number) => {
    const { threads, map } = session.view()
    const total = [...Object.values(threads).flat(), ...map].reduce((sum, { text }) => sum + text.length, 0)
    wait(session, thinking + (total - read) / 15)
    read = total
  }
  const buy = (key: string) => {
    session.act(key)
    readAll(5)
  }
  readAll(15)
  while (!session.view().state.arrived.info && !session.view().state.ending) wait(session, 1)
  for (const subject of SHARED) {
    for (const point of subject) if (byPoint[point]) buy(byPoint[point])
    const [one, other] = subject.map((point) => night.lies.includes(point))
    known.disputes.set(subject, one !== other)
  }
  for (let sent = 0; sent < festival.accusations; sent++) {
    const { state } = session.view()
    const open = possible(known).map((lies) => lies.filter((point) => !known.answers.has(point)))
      .flatMap((lies) => lies).filter((point) => !state.closed.includes(speakerOf(point)))
    if (open.length === 0) break
    // The phrase most often false in what is left, then the cheapest to check.
    const odds = (point: PointId) => open.filter((candidate) => candidate === point).length
    const price = (point: PointId) => (byPoint[point] && !state.heard.includes(point) ? 1 : 0) + (state.sources.includes(sourceOf(point)) ? 0 : 4)
    const best = [...new Set(open)].map((point) => ({ point, at: rng() }))
      .sort((a, b) => odds(b.point) - odds(a.point) || price(a.point) - price(b.point) || a.at - b.at)[0].point
    if (byPoint[best]) buy(byPoint[best])
    if (!session.view().state.sources.includes(sourceOf(best))) buy(sourceOf(best))
    const { lyingFact } = points[best]
    if (session.confront(speakerOf(best), best, lyingFact)) known.answers.set(best, answerTo(festival, night, best, lyingFact) === 'dodge')
    readAll(3)
  }
  // To whoever is there in most of what is left.
  const left = possible(known)
  const there = ({ id }: { id: Contact }) => left.filter((lies) => !absentIn(lies).includes(id)).length
  const most = Math.max(...contacts.map(there))
  const likely = contacts.filter((contact) => there(contact) === most)
  session.act(`partir_${likely[Math.floor(rng() * likely.length)].id}`)
}

/**
 * The best that disputes can give: the pairs of lies fall into seven groups that look the same (two subjects in
 * dispute, one, or none), and one guess is right in each. 7 in 27.
 */
export function disputeCeiling(): number {
  const looks = new Set(LIES.map((lies) => SHARED.map(([one, other]) => lies.includes(one) !== lies.includes(other)).join()))
  return looks.size / LIES.length
}
