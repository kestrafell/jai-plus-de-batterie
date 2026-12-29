import { describe, expect, it } from 'vitest'
import { surprise } from '../../src/episodes/surprise'
import { against } from '../../src/episodes/surprise/nights'
import { Session } from '../../src/game/session'
import { MODES, wait } from '../players'
import { ANY_NIGHT, departureCost } from './players'

// The library, a choir, on foot. Inès watches the door of the swimming pool, Zoé that of the supermarket.
const NIGHT = surprise.parseNight(ANY_NIGHT)!
const start = (timed = false) => new Session(surprise, NIGHT, timed)
const answers = (session: Session) => session.view().options.flatMap(({ action }) => (action.kind === 'answer' ? action.id : []))
const all = (session: Session, ...keys: string[]) => {
  for (const key of keys) session.act(key)
  const { state, epilogue } = session.view()
  return { ending: state.ending, told: epilogue.map(({ text }) => text).join(' ') }
}
const HOLD = ['bibliotheque', 'chorale', 'pied']

describe('the questions of Inès', () => {
  it('come one after the other, each when the one before has its answer, and never with time', () => {
    const session = start(true)
    expect(answers(session)).toEqual(['piscine', 'supermarche', 'bibliotheque'])
    wait(session, 200)
    expect(answers(session)).toEqual(['piscine', 'supermarche', 'bibliotheque'])
    session.act('bibliotheque')
    expect(answers(session)).toEqual(['tele', 'enfants', 'chorale'])
    session.act('chorale')
    expect(answers(session)).toEqual(['bus', 'velo', 'pied'])
    expect(session.view().options.some(({ key }) => key === 'monter')).toBe(false)
    session.act('pied')
    expect(answers(session)).toEqual([])
    expect(session.view().opinions).toEqual([])
    expect(session.view()).toMatchObject({ state: { answers: HOLD, slips: [], questions: [] }, clashes: [] })
    expect(session.view().options.find(({ key }) => key === 'monter')).toMatchObject({ enabled: true })
  })

  it('cost nothing when the excuse holds, whatever the battery', () => {
    const session = start()
    const { battery } = session.view().state
    session.act('bibliotheque')
    expect(session.view().state.battery).toBe(battery)
  })

  it('send back the phrase and the fact when it does not, word for word as its source says it, with the place', () => {
    const session = start(true)
    session.act('plan')
    const { state: { battery }, map } = session.view()
    session.act('bibliotheque')
    session.act('enfants')
    const { state, threads, clashes, facts } = session.view()
    expect(state).toMatchObject({ slips: ['enfants'], questions: ['bruit', 'retour'], battery: battery - surprise.ask!.price, ending: null })
    expect(answers(session)).toEqual(['tele', 'chorale'])
    // On the map, the place is only named above.
    const fact = `Bibliothèque. ${map.find((line) => line.fact === 'plan_bibliotheque_bruit')!.text}`
    expect(facts.find(({ id }) => id === 'plan_bibliotheque_bruit')!.text).toBe(fact)
    expect(clashes).toEqual([{ excuse: 'enfants', said: 'c\'est un groupe d\'enfants', facts: [fact], why: expect.stringContaining('19:31') }])
    const last = threads.ines.slice(-5).map(({ text }) => text)
    expect(last).toEqual(['c\'est un groupe d\'enfants', 'tu me dis « c\'est un groupe d\'enfants ». et moi j\'ai ça :', fact, 'ça ne colle pas', expect.stringContaining('une chance')])
    // It opens no source.
    expect(facts).toHaveLength(9)
  })

  it('send back both halves for a place: who watched, and which door', () => {
    const session = start(true)
    session.act('supermarche')
    const { threads, clashes } = session.view()
    const quoted = [expect.stringMatching(/^Zoé à Inès, 19:38 .*le cinéma/), expect.stringMatching(/^Supermarché .*en face du cinéma/)]
    expect(clashes).toEqual([{ excuse: 'supermarche', said: 'je suis au supermarché depuis 19:15', facts: quoted, why: expect.stringContaining('Zoé') }])
    expect(threads.ines.slice(-5, -1).map(({ text }) => text)).toEqual([expect.stringMatching(/^tu me dis .*et moi j'ai ça :$/), ...quoted, 'ça ne colle pas'])
  })

  it('take one tap for one answer, and nothing that is not asked', () => {
    const session = start()
    for (const key of ['tele', 'pied', 'monter', 'piscine', 'piscine', 'piscine']) session.act(key)
    expect(session.view().state).toMatchObject({ answers: [], slips: ['piscine'], ending: null })
  })

  it('count the place that holds on the map, even after a slip on the place', () => {
    const session = start()
    all(session, 'supermarche', 'bibliotheque', 'chorale', 'pied', 'monter')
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
      expect(session.confront(who, 'piscine', 'photo_repere')).toBe(false)
    }
  })

  it('come in a group where each message says from whom it is', () => {
    const session = start(true)
    wait(session, 430)
    const members = surprise.contacts.find(({ id }) => id === 'salon')!.members!.map(({ id }) => id)
    const writers = new Set(session.view().threads.salon.map(({ from }) => from))
    expect([...writers].sort()).toEqual([...members].sort())
  })
})

describe('the ends of the surprise', () => {
  const SOURCES = surprise.sources.map(({ id }) => id)
  /** The four sources leave enough for the whole evening: only someone who wastes the battery runs low. */
  const low = (session: Session, battery: number) => {
    for (let i = 0; i < 10; i++) session.toggleEco()
    while (session.view().state.battery > battery && !session.view().state.ending) wait(session, 1)
    return session
  }

  it('no slip: the surprise, and in the dark below the price', () => {
    expect(all(start(), ...HOLD, 'monter')).toMatchObject({ ending: 'rentre', told: expect.stringContaining('à 20 h') })
    const session = start(true)
    all(session, ...SOURCES, ...HOLD)
    expect(all(low(session, 3), 'monter')).toMatchObject({ ending: 'eteint', told: expect.stringContaining('souffle par erreur') })
  })

  it('no slip but too much small talk: in the dark, with or without a time limit', () => {
    const talk = ['froid', 'soiree', 'cachette', 'cadeau']
    const untimed = start()
    all(untimed, ...SOURCES, ...talk, ...HOLD)
    expect(untimed.view().state.battery).toBeLessThan(departureCost())
    expect(all(untimed, 'monter')).toMatchObject({ ending: 'eteint' })
    const timed = start(true)
    all(timed, ...SOURCES, ...talk, ...HOLD)
    wait(timed, 450)
    expect(all(timed, 'monter')).toMatchObject({ ending: 'eteint' })
    // A slip on top of it, and she comes with soup.
    const slipped = start()
    expect(all(slipped, ...SOURCES, ...talk, 'piscine')).toMatchObject({ ending: 'vu' })
  })

  it('no slip: what Inès thought of each answer, and nothing of it after a slip', () => {
    const clean = start()
    all(clean, ...HOLD, 'monter')
    expect(clean.view().opinions.map(({ excuse }) => excuse)).toEqual(HOLD)
    const slipped = start()
    all(slipped, 'piscine', ...HOLD, 'monter')
    expect(slipped.view().opinions).toEqual([])
  })

  it('without a time limit, the reserve pays for the sources, a slip, any two jokes and the departure, but not for everything', () => {
    for (const pair of [['froid', 'soiree'], ['cachette', 'cadeau'], ['froid', 'cadeau']]) {
      expect(all(start(), ...SOURCES, 'piscine', ...pair, ...HOLD, 'monter')).toMatchObject({ ending: 'hasard' })
    }
    // Three first, and the slip is one too many.
    expect(all(start(), ...SOURCES, 'froid', 'soiree', 'cachette', 'piscine')).toMatchObject({ ending: 'vu' })
  })

  it('one slip: she pretends, and comes with soup below the price', () => {
    expect(all(start(), 'piscine', ...HOLD, 'monter')).toMatchObject({ ending: 'hasard', told: expect.stringContaining('étonnée') })
    const session = start(true)
    all(session, ...SOURCES, 'piscine', ...HOLD)
    expect(all(low(session, 3), 'monter')).toMatchObject({ ending: 'vu', told: expect.stringContaining('soupe') })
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
    expect(all(low(other, 2), 'supermarche')).toMatchObject({ ending: 'arnaque' })
  })

  const toldOf = (session: Session) => session.view().epilogue.map(({ text }) => text).join(' ')

  it('silence: she worries, at 20:00, and the end says so', () => {
    const session = start(true)
    wait(session, 471)
    expect(session.view()).toMatchObject({ clock: '20:00', state: { ending: 'vu' } })
    expect(toldOf(session)).toMatch(/20:00.*Inès de monter/)
    expect(toldOf(session)).not.toMatch(/écran|blagues|trois réponses/)
    const held = start(true)
    all(held, 'froid', ...HOLD)
    wait(held, 471)
    expect(toldOf(held)).toMatch(/20:00.*Tes trois réponses tenaient/)
    expect(toldOf(held)).not.toMatch(/écran|blagues/)
  })

  it('an empty battery says so too, blames the small talk only when some was bought, and names the screen once', () => {
    const bought = start()
    expect(all(bought, ...SOURCES, 'froid', 'soiree', 'cachette', 'cadeau', 'piscine').ending).toBe('vu')
    expect(toldOf(bought)).toMatch(/écran s'éteint.*blagues, ça consomme/)
    expect(toldOf(bought)).not.toMatch(/20:00|trois réponses/)
    const quiet = start(true)
    all(quiet, ...SOURCES)
    expect(all(low(quiet, 10), 'piscine').ending).toBe('vu')
    expect(toldOf(quiet)).toMatch(/écran s'éteint/)
    expect(toldOf(quiet)).not.toMatch(/blagues|20:00/)
    const leaving = start(true)
    all(leaving, ...SOURCES, 'piscine', ...HOLD)
    expect(all(low(leaving, 3), 'monter').ending).toBe('vu')
    expect(toldOf(leaving).match(/écran s'éteint/g)).toHaveLength(1)
    // The three that held are not all that was said.
    expect(toldOf(leaving)).toMatch(/Tes trois réponses ont fini par tenir/)
  })

  it('each judged answer has its moment: one line that accepts, or the phrase, the facts and the verdict', () => {
    const session = start()
    const beats = () => session.view().threads.ines.flatMap(({ beat }) => beat ?? [])
    all(session, HOLD[0])
    expect(beats()).toEqual(['accepts'])
    all(session, 'tele')
    expect(beats()).toEqual(['accepts', 'quotes', 'proves', 'refuses'])
    expect(session.view().threads.ines.filter(({ beat }) => beat === 'proves').map(({ text }) => text)).toEqual(session.view().clashes[0].facts)
    // A place needs two facts.
    const lost = start()
    all(lost, 'piscine')
    expect(lost.view().threads.ines.filter(({ beat }) => beat === 'proves')).toHaveLength(2)
  })

  it('the screens get the words of the nine excuses and the price of the departure from the start', () => {
    const { excuses, departure } = start().view()
    expect(Object.keys(excuses)).toEqual(surprise.ask!.questions.flatMap((question) => question.excuses))
    expect(departure).toBe(departureCost())
  })

  it('the pigeon is only for who met it', () => {
    const quick = start(true)
    expect(all(quick, ...HOLD, 'monter').told).not.toContain('pigeon')
    const slow = start(true)
    wait(slow, 200)
    expect(all(slow, ...HOLD, 'monter').told).toContain('pigeon')
  })
})

it.each(MODES)('all 216 cases can be won after opening everything, and after one slip too, timed: $timed', ({ timed }) => {
  // One night of each case, with the other lines and the unsent message all in turn.
  const nights = surprise.allNights().filter((_, i) => i % 486 === (Math.floor(i / 486) * 100) % 486)
  expect(new Set(nights.map((night) => JSON.stringify([night.truth, Object.keys(against(night))]))).size).toBe(216)
  const failed = nights.filter((night) => [false, true].some((slips) => {
    const session = new Session(surprise, night, timed)
    if (timed) wait(session, 120)
    for (const { id } of surprise.sources) session.act(id)
    if (session.view().state.sources.length < 4) return true
    if (slips) session.act(Object.keys(against(night))[Number(night.values!.vocal_bruit === 'tele')])
    for (const excuse of Object.values(night.truth!)) session.act(excuse)
    session.act('monter')
    return session.view().state.ending !== (slips ? 'hasard' : 'rentre')
  }))
  expect(failed).toEqual([])
  expect(departureCost()).toBeGreaterThan(0)
})
