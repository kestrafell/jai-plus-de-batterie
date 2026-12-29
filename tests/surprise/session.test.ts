import { describe, expect, it } from 'vitest'
import { surprise } from '../../src/episodes/surprise'
import { against } from '../../src/episodes/surprise/nights'
import { Session } from '../../src/game/session'
import { MODES, wait } from '../players'
import { ANY_NIGHT, departureCost } from './players'

// The library, roadworks, on foot. The photo rules out the swimming pool, the messages the supermarket and the bus.
const NIGHT = surprise.parseNight(ANY_NIGHT)!
const start = (timed = false) => new Session(surprise, NIGHT, timed)
const answers = (session: Session) => session.view().options.flatMap(({ action }) => (action.kind === 'answer' ? action.id : []))
const all = (session: Session, ...keys: string[]) => {
  for (const key of keys) session.act(key)
  const { state, epilogue } = session.view()
  return { ending: state.ending, told: epilogue.map(({ text }) => text).join(' ') }
}
const HOLD = ['bibliotheque', 'travaux', 'pied']

describe('the questions of Inès', () => {
  it('come one after the other, each when the one before has its answer, and never with time', () => {
    const session = start(true)
    expect(answers(session)).toEqual(['piscine', 'supermarche', 'bibliotheque'])
    wait(session, 200)
    expect(answers(session)).toEqual(['piscine', 'supermarche', 'bibliotheque'])
    session.act('bibliotheque')
    expect(answers(session)).toEqual(['tele', 'travaux', 'enfants'])
    session.act('travaux')
    expect(answers(session)).toEqual(['bus', 'velo', 'pied'])
    expect(session.view().options.some(({ key }) => key === 'monter')).toBe(false)
    session.act('pied')
    expect(answers(session)).toEqual([])
    expect(session.view()).toMatchObject({ state: { answers: HOLD, slips: [], questions: [] }, clashes: [] })
    expect(session.view().options.find(({ key }) => key === 'monter')).toMatchObject({ enabled: true })
  })

  it('cost nothing when the excuse holds, whatever the battery', () => {
    const session = start()
    const { battery } = session.view().state
    session.act('bibliotheque')
    expect(session.view().state.battery).toBe(battery)
  })

  it('send back the phrase and the fact when it does not, word for word as its source says it', () => {
    const session = start(true)
    session.act('plan')
    const { state: { battery }, map } = session.view()
    session.act('bibliotheque')
    session.act('enfants')
    const { state, threads, clashes, facts } = session.view()
    expect(state).toMatchObject({ slips: ['enfants'], questions: ['bruit', 'retour'], battery: battery - surprise.ask!.price, ending: null })
    expect(answers(session)).toEqual(['tele', 'travaux'])
    const fact = map.find((line) => line.fact === 'plan_bibliotheque_bruit')!.text
    expect(clashes).toEqual([{ excuse: 'enfants', said: 'c\'est un groupe d\'enfants', fact }])
    const last = threads.ines.slice(-6).map(({ text }) => text)
    expect(last).toEqual(['c\'est un groupe d\'enfants', 'tu me dis « c\'est un groupe d\'enfants »', 'et moi j\'ai ça :', fact, 'ça ne colle pas', expect.stringContaining('une chance')])
    // It opens no source.
    expect(facts).toHaveLength(6)
  })

  it('take one tap for one answer, and nothing that is not asked', () => {
    const session = start()
    for (const key of ['tele', 'pied', 'monter', 'piscine', 'piscine', 'piscine']) session.act(key)
    expect(session.view().state).toMatchObject({ answers: [], slips: ['piscine'], ending: null })
  })

  it('count the place that holds on the map, even after a slip on the place', () => {
    const session = start()
    all(session, 'supermarche', 'bibliotheque', 'travaux', 'pied', 'monter')
    expect(session.view()).toMatchObject({ state: { slips: ['supermarche'], answers: HOLD, ending: 'hasard' } })
    // On the line of the supermarket, walking home was ruled out.
    expect(NIGHT.values!.plan_supermarche_retour).toBe('pied')
  })

  it('leave nobody to accuse', () => {
    const session = start()
    session.act('photo')
    const { confronting } = session.view()
    for (const who of ['ines', 'salon']) {
      expect(confronting[who].enabled).toBe(false)
      expect(session.confront(who, 'piscine', 'photo_lieu')).toBe(false)
    }
  })

  it('come in a group where each message says from whom it is', () => {
    const session = start(true)
    wait(session, 410)
    const members = surprise.contacts.find(({ id }) => id === 'salon')!.members!.map(({ id }) => id)
    const writers = new Set(session.view().threads.salon.map(({ from }) => from))
    expect([...writers].sort()).toEqual([...members].sort())
  })
})

describe('the ends of the surprise', () => {
  const SOURCES = surprise.sources.map(({ id }) => id)
  const low = (session: Session, battery: number) => {
    while (session.view().state.battery > battery && !session.view().state.ending) wait(session, 1)
    return session
  }

  it('no slip: the surprise, and in the dark below the price', () => {
    expect(all(start(), ...HOLD, 'monter')).toMatchObject({ ending: 'rentre', told: expect.stringContaining('à 20 h') })
    const session = start(true)
    all(session, ...SOURCES, ...HOLD)
    expect(all(low(session, 5), 'monter')).toMatchObject({ ending: 'eteint', told: expect.stringContaining('bougies par erreur') })
  })

  it('one slip: she pretends, and comes with soup below the price', () => {
    expect(all(start(), 'piscine', ...HOLD, 'monter')).toMatchObject({ ending: 'hasard', told: expect.stringContaining('étonnée') })
    const session = start(true)
    all(session, ...SOURCES, 'piscine', ...HOLD)
    expect(all(low(session, 5), 'monter')).toMatchObject({ ending: 'vu', told: expect.stringContaining('soupe') })
  })

  it('two slips, on one question or on two: too early, with what each ran into', () => {
    for (const [first, second] of [[['piscine'], ['supermarche']], [['piscine'], [...HOLD.slice(0, 1), 'tele']], [[...HOLD.slice(0, 2), 'bus'], ['velo']]]) {
      const session = start()
      all(session, ...first)
      expect(session.view().state.ending).toBeNull()
      expect(all(session, ...second)).toMatchObject({ ending: 'arnaque', told: expect.stringContaining('carton') })
      const { clashes, state } = session.view()
      expect(clashes.map(({ excuse }) => excuse)).toEqual(state.slips)
      expect(clashes).toHaveLength(2)
      expect(state.battery).toBeGreaterThan(0)
    }
  })

  it('a slip with too little left empties the battery, and never leaves the night stuck', () => {
    const session = start(true)
    all(session, ...SOURCES)
    expect(all(low(session, 10), 'piscine')).toMatchObject({ ending: 'vu' })
    expect(session.view()).toMatchObject({ state: { battery: 0 }, options: [] })
    // A second one still ends it as a second one.
    const other = start(true)
    all(other, ...SOURCES, 'piscine')
    expect(all(low(other, 3), 'supermarche')).toMatchObject({ ending: 'arnaque' })
  })

  it('silence: she worries, at 20:00', () => {
    const session = start(true)
    wait(session, 451)
    expect(session.view()).toMatchObject({ clock: '20:00', state: { ending: 'vu' } })
  })
})

it.each(MODES)('all 216 cases can be won after opening everything, and after one slip too, timed: $timed', ({ timed }) => {
  // One night of each case, with the other lines and the unsent message all in turn.
  const nights = surprise.allNights().filter((_, i) => i % 729 === (Math.floor(i / 729) * 100) % 729)
  expect(new Set(nights.map((night) => JSON.stringify([night.truth, against(night)]))).size).toBe(216)
  const failed = nights.filter((night) => [false, true].some((slips) => {
    const session = new Session(surprise, night, timed)
    if (timed) wait(session, 120)
    for (const { id } of surprise.sources) session.act(id)
    if (session.view().state.sources.length < 4) return true
    if (slips) session.act(night.values!.vocal_bruit === 'tele' ? night.values!.photo_lieu : night.values!.message_lieu)
    for (const excuse of Object.values(night.truth!)) session.act(excuse)
    session.act('monter')
    return session.view().state.ending !== (slips ? 'hasard' : 'rentre')
  }))
  expect(failed).toEqual([])
  expect(departureCost()).toBeGreaterThan(0)
})
