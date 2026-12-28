/** The players of night 3: one phone is wrong, one thing can be sent, and the hours must then be put in order. */
import type { Contact, Night, PointId, Source } from '../../src/episodes/types'
import { coloc } from '../../src/episodes/coloc'
import { PHRASES } from '../../src/episodes/coloc/nights'
import { answerTo } from '../../src/game/rules'
import type { Session } from '../../src/game/session'
import { SLIP, pick, questionsOf, shuffled, wait, type Player } from '../players'

const { points, facts, contacts, prices } = coloc
const CONTACTS = contacts.map(({ id }) => id)
const sourceOf = (point: PointId): Source => facts[points[point].lyingFact].source
const hourOf = (who: Contact) => PHRASES[who][0]
/** In the order of what each phone showed: how likely it is that this phone is behind, or ahead. */
const WEIGHTS = [[3, 2], [3, 2], [2, 3]]
/** Seconds to add a length to an hour, and compare. */
const SUM = 10

/** What the phones showed, the earliest first. On screen from the start. */
const announced = (session: Session) => CONTACTS.flatMap((who) => session.view().phrases[who])
  .filter(({ id }) => id.startsWith('H')).map(({ id, text }) => ({ who: points[id].speaker, hour: /\d\d:\d\d/.exec(text)![0] }))
  .sort((one, other) => one.hour.localeCompare(other.hour)).map(({ who }) => who)

/** Where the key is if this phone is behind, or ahead: it then goes last, or first. */
const latest = (order: Contact[], wrong: Contact, isBehind: boolean) =>
  isBehind ? wrong : order.filter((who) => who !== wrong)[1]

/** The likeliest place when the wrong phone is one of these: someone who knows the odds of the game by heart. */
function likeliest(order: Contact[], suspects: Contact[]): Contact {
  const odds = Object.fromEntries(order.map((who) => [who, 0]))
  order.forEach((who, rank) => {
    if (suspects.includes(who)) [true, false].forEach((isBehind, i) => { odds[latest(order, who, isBehind)] += WEIGHTS[rank][i] })
  })
  return [...order].sort((one, other) => odds[other] - odds[one])[0]
}

/** Reads what is new at this speed, after some thinking. */
function reader(session: Session, speed: number) {
  let read = 0
  return (thinking: number) => {
    const { threads, map } = session.view()
    const total = [...Object.values(threads).flat(), ...map].reduce((sum, { text }) => sum + text.length, 0)
    wait(session, thinking + (total - read) / speed)
    read = total
  }
}

function hearAll(session: Session, readAll: (thinking: number) => void) {
  readAll(15)
  while (!CONTACTS.every((who) => session.view().state.arrived[who]) && !session.view().state.ending) wait(session, 1)
}

/** Trusts every phone. */
export const lastAnnounced: Player = (session) => {
  hearAll(session, reader(session, 15))
  session.act(`partir_${announced(session)[2]}`)
}

/** Sends the hour of someone with the fact of the same event, without doing the sum, then plays the best odds. */
export const blindSender: Player = (session, night, rng) => {
  const readAll = reader(session, 15)
  hearAll(session, readAll)
  const who = pick(rng, CONTACTS)
  session.act(sourceOf(hourOf(who)))
  readAll(5)
  const { lyingFact } = points[hourOf(who)]
  session.confront(who, hourOf(who), lyingFact)
  readAll(5)
  const isFound = answerTo(coloc, night, hourOf(who), lyingFact) === 'dodge'
  session.act(`partir_${likeliest(announced(session), isFound ? [who] : CONTACTS.filter((other) => other !== who))}`)
}

const minutesIn = (text: string) => {
  const [hours, minutes] = /\d\d:\d\d/.exec(text)![0].split(':').map(Number)
  return hours * 60 + minutes
}

/** Opens the source that dates the hour of this person. The minutes from the start of the event to that hour, if it could be opened. */
function gapOf(session: Session, who: Contact): number | undefined {
  session.act(sourceOf(hourOf(who)))
  const { phrases, facts: found } = session.view()
  const fact = found.find(({ id }) => id === points[hourOf(who)].lyingFact)
  return fact && minutesIn(phrases[who].find(({ id }) => id === hourOf(who))!.text) - minutesIn(fact.text)
}

/** Never reads how long an event lasted: sends the first hour that is not at the usual distance from its start. */
export const usualGap = (least: number, most: number): Player => (session, _night, rng) => {
  const readAll = reader(session, 15)
  hearAll(session, readAll)
  const order = announced(session)
  for (const who of shuffled(rng, CONTACTS)) {
    const gap = gapOf(session, who)
    readAll(10)
    if (gap === undefined || (gap >= least && gap <= most)) continue
    session.confront(who, hourOf(who), points[hourOf(who)].lyingFact)
    readAll(5)
    session.act(`partir_${latest(order, who, gap < least)}`)
    return
  }
  session.act(`partir_${order[2]}`)
}

/** Knows no usual distance: opens the three, and sends the one furthest from the two others. */
export const oddGap: Player = (session) => {
  const readAll = reader(session, 15)
  hearAll(session, readAll)
  const order = announced(session)
  const gaps = CONTACTS.map((who) => {
    const gap = gapOf(session, who) ?? 0
    readAll(10)
    return { who, gap }
  }).sort((one, other) => one.gap - other.gap)
  const isLeast = gaps[1].gap - gaps[0].gap > gaps[2].gap - gaps[1].gap
  const { who } = gaps[isLeast ? 0 : 2]
  session.confront(who, hourOf(who), points[hourOf(who)].lyingFact)
  readAll(5)
  session.act(`partir_${latest(order, who, isLeast)}`)
}

interface Skill {
  /** Characters read per second. */
  reading: number
  /** Chance of a right sum, then of turning the error the right way. A wrong sum hides an error, or makes one up, one time in two. */
  counts: number
  /** Chance of taking an odd detail for the wrong hour. */
  fooled: number
  /** Once two phones are cleared, takes the third for the wrong one without a sum: then guesses which way it is wrong. */
  eliminates: boolean
  /** Knows from other nights that the kitchen dates nothing, and that no question helps. */
  planned?: boolean
}

/**
 * Opens the sources in any order, with two questions after each, and does the sum when an hour and its event are both there.
 * Sends the first thing that seems wrong. Without any wrong phone in mind at the end, trusts the last hour announced.
 */
const counting = ({ reading, counts, fooled, eliminates, planned = false }: Skill): Player => (session, night, rng) => {
  const view = () => session.view()
  const readAll = reader(session, reading)
  hearAll(session, readAll)
  const order = announced(session)
  const home = view().options.find(({ key }) => key === `partir_${CONTACTS[0]}`)?.cost ?? 0
  const buy = (key: string, left: number) => {
    const { options, state } = view()
    const offer = options.find((option) => option.key === key)
    if (!offer?.enabled || state.battery <= offer.cost + left) return
    session.act(key)
    readAll(5)
  }
  const cleared = new Set<Contact>()
  const judged = new Set<PointId>()
  let wrong: { who: Contact; counted: boolean } | null = null
  /** Tells whether it was an ordinary answer, which clears the phone. */
  const send = (phrase: PointId, fact: string, counted: boolean) => {
    const { speaker } = points[phrase]
    wait(session, 10)
    const sent = session.confront(speaker, phrase, fact)
    readAll(5)
    if (!sent || rng() < SLIP) return
    const answer = answerTo(coloc, night, phrase, fact)
    if (answer === 'dodge') wrong = { who: speaker, counted }
    else if (fact === points[hourOf(speaker)].lyingFact) {
      cleared.add(speaker)
      if (wrong?.who === speaker) wrong = null
    }
  }
  const isProven = () => view().state.proven.length > 0

  const judge = () => {
    const { facts: found, phrases } = view()
    if (found.length > 0 && rng() < SLIP) {
      const phrase = pick(rng, Object.values(phrases).flat()).id
      send(phrase, pick(rng, found).id, false)
    }
    for (const point of Object.keys(points)) {
      if (isProven() || view().state.ending) return
      const { speaker, lyingFact } = points[point]
      if (judged.has(point) || !view().state.heard.includes(point) || !found.some(({ id }) => id === lyingFact)) continue
      judged.add(point)
      const isWrong = night.lies.includes(point)
      if (point !== hourOf(speaker)) {
        if (night.odds.includes(point) && rng() < fooled) send(point, lyingFact, false)
      } else if (!cleared.has(speaker)) {
        const isThird = eliminates && cleared.size === CONTACTS.length - 1
        if (!isThird) wait(session, SUM)
        const seemsWrong = isThird || (rng() < counts ? isWrong : rng() < 0.5)
        if (!seemsWrong) {
          cleared.add(speaker)
          continue
        }
        wrong ??= { who: speaker, counted: !isThird }
        send(point, lyingFact, !isThird)
      }
    }
  }

  const questions = planned ? [] : shuffled(rng, Object.keys(questionsOf(coloc).to))
  const useful = planned ? CONTACTS.map((who) => sourceOf(hourOf(who))) : coloc.sources.map(({ id }) => id)
  for (const id of shuffled(rng, useful)) {
    buy(id, Math.max(home, prices.confront))
    for (const question of questions.splice(0, 2)) buy(question, prices.confront)
    judge()
    if (isProven()) break
  }
  if (!isProven()) {
    wait(session, 20)
    judge()
  }
  // Two cleared: the third is the one, even if it could not be sent.
  const left = CONTACTS.filter((who) => !cleared.has(who))
  if (!wrong && eliminates && left.length === 1) wrong = { who: left[0], counted: false }
  session.act(`partir_${destination(wrong)}`)

  function destination(found: typeof wrong): Contact {
    if (!found) return order[2]
    if (!found.counted) return likeliest(order, [found.who])
    // The sum also says which way. On an innocent phone, it can only say something at random.
    const isBehind = night.lies[0] === hourOf(found.who) ? night.truth![found.who] > night.values![`heure_${found.who}`] : rng() < 0.5
    return latest(order, found.who, rng() < counts ? isBehind : !isBehind)
  }
}

export const careful = (counts: number, eliminates = false) => counting({ reading: 15, counts, fooled: 0.2, eliminates })
export const planner = counting({ reading: 15, counts: 0.85, fooled: 0.2, eliminates: false, planned: true })
export const average = counting({ reading: 10, counts: 0.5, fooled: 0.3, eliminates: false })
