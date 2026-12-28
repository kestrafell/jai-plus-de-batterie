/** The players of night 2 who never judge a fact, and how often they may succeed. */
import type { Contact, Night, PointId } from '../../src/episodes/types'
import { festival } from '../../src/episodes/festival'
import { answerTo } from '../../src/game/rules'
import type { Session } from '../../src/game/session'
import { SLIP, matchingPlanner, pick, questionsOf, wait, type Player } from '../players'

/** Told by two people: they contradict each other when only one is wrong. */
const SHARED: [PointId, PointId][] = [['TZ', 'TF'], ['VK', 'VZ'], ['NF', 'NK']]
const { points, facts, contacts } = festival
const speakerOf = (point: PointId): Contact => points[point].speaker
const sourceOf = (point: PointId) => facts[points[point].lyingFact].source

/** Every phrase with the fact of its subject, without judging. */
export const matcher = (order: string[]) => matchingPlanner(order)

/** Reads what is new at 15 characters a second, after some thinking. */
function reader(session: Session) {
  let read = 0
  return (thinking: number) => {
    const { threads, map } = session.view()
    const total = [...Object.values(threads).flat(), ...map].reduce((sum, { text }) => sum + text.length, 0)
    wait(session, thinking + (total - read) / 15)
    read = total
  }
}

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
  const readAll = reader(session)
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
    // Only the order matters: any source costs more than any question.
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

/**
 * Asks the six questions, then opens the sources of the disputed subjects first, the others in any order.
 * Judges like the careful player: sees 85 % of the contradictions, takes one odd detail in five for a lie, slips as
 * often. Counts no odds: when one side of a dispute is not the liar, does not turn to the other.
 */
export const disputeFirst: Player = (session, night, rng) => {
  const { byPoint } = questionsOf(festival)
  const readAll = reader(session)
  const view = () => session.view()
  readAll(15)
  while (!view().state.arrived.info && !view().state.ending) wait(session, 1)
  for (const key of Object.values(byPoint)) {
    session.act(key!)
    readAll(5)
  }
  const disputed = new Set(SHARED.filter(([one, other]) => night.lies.includes(one) !== night.lies.includes(other)).map(([one]) => sourceOf(one)))
  const order = festival.sources.map(({ id }) => ({ id, rank: (disputed.has(id) ? 0 : 1) + rng() })).sort((a, b) => a.rank - b.rank)
  const home = view().options.find(({ key }) => key === 'partir_zoe')!.cost
  const unmasked: Contact[] = []
  const send = (point: PointId, fact: string) => {
    wait(session, 10)
    const sent = session.confront(speakerOf(point), point, fact)
    readAll(5)
    if (sent && answerTo(festival, night, point, fact) === 'dodge' && rng() >= SLIP) unmasked.push(speakerOf(point))
  }
  for (const { id } of order) {
    const { state, options } = view()
    const offer = options.find(({ key }) => key === id)
    if (state.closed.length === festival.accusations || !offer || state.battery <= offer.cost + home + festival.prices.confront) break
    session.act(id)
    readAll(5)
    if (rng() < SLIP) send(pick(rng, Object.keys(points)), pick(rng, view().facts).id)
    for (const point of Object.keys(points).filter((candidate) => sourceOf(candidate) === id)) {
      if (view().state.closed.includes(speakerOf(point))) continue
      const answer = answerTo(festival, night, point, points[point].lyingFact)
      if (rng() < (answer === 'dodge' ? 0.85 : answer === 'explain' ? 0.2 : 0)) send(point, points[point].lyingFact)
    }
  }
  session.act(`partir_${pick(rng, contacts.filter(({ id }) => !unmasked.includes(id))).id}`)
}
