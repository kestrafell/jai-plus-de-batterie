import { readFileSync } from 'node:fs'
import { Compiler } from 'inkjs/full'
import { describe, expect, it, vi } from 'vitest'
import { bus } from '../src/episodes/bus'
import type { Contact, Night, PointId } from '../src/episodes/types'
import { Session, type View } from '../src/game/session'
import { Story } from '../src/story/story'

const CONFRONT_COST = bus.prices.confront

/** Inès lies about where they met, her photo is odd. Léo's position is odd. */
const NIGHT: Night = {
  right: 'leo', lies: ['I2'], odds: ['I1', 'L1'], versions: { L1: 1, L2: 2, L3: 1, I1: 2, I2: 1, I3: 2 }, flavour: 0,
}

const session = (timed = true, night = NIGHT) => new Session(bus, night, timed)

function run(s: Session, seconds: number) {
  for (let i = 0; i < seconds; i++) s.advance(1)
}

const texts = (knot: string, night = NIGHT) => new Story(bus, night).play(knot).map((line) => line.text)
const said = (view: View, thread: keyof View['threads']) => view.threads[thread].map((line) => line.text)
const keys = (s: Session) => s.view().options.map((option) => option.key)
const option = (s: Session, key: string) => s.view().options.find((o) => o.key === key)
/** How many of the lines of this knot's first sentence are in the thread. */
const count = (s: Session, thread: keyof View['threads'], knot: string) =>
  said(s.view(), thread).filter((text) => text === texts(knot)[0]).length

describe('clock', () => {
  it('runs 25 minutes in 450 seconds', () => {
    const s = session()
    expect(s.view().clock).toBe('23:47')
    run(s, 18)
    expect(s.view().clock).toBe('23:48')
    run(s, 216)
    expect(s.view().clock).toBe('00:00')
  })

  it('stops at 00:12 on an unseen message', () => {
    const s = session()
    run(s, 480)
    const view = s.view()
    expect(view.clock).toBe('00:12')
    expect(view.state.ending).toBe('vu')
    expect(view.options).toEqual([])
    expect(view.epilogue.map((line) => line.text)).toEqual(texts('fin_vu'))
  })

  it('counts at most one second per call', () => {
    const s = session()
    s.advance(600)
    expect(s.view().state.elapsed).toBe(1)
    expect(s.view().state.battery).toBeCloseTo(99.9)
  })

  it('ignores a step that is not a positive number', () => {
    const s = session()
    const before = s.view()
    for (const seconds of [0, -5, NaN]) s.advance(seconds)
    expect(s.view()).toEqual(before)
  })

  it('spends nothing while paused', () => {
    const s = session()
    run(s, 5)
    const before = s.view()
    s.pause()
    s.advance(600)
    run(s, 600)
    expect(s.view()).toEqual(before)
    s.resume()
    expect(s.view().state.battery).toBe(before.state.battery)
    s.advance(1)
    expect(s.view().state.elapsed).toBe(6)
  })

  it('adds up fractions of a second to the arrival time', () => {
    const s = session()
    for (let i = 0; i < 150; i++) s.advance(0.1)
    expect(said(s.view(), 'ines')).toEqual(texts('ines_0'))
  })
})

describe('arrivals', () => {
  it('delivers each message at its time', () => {
    const s = session()
    expect(said(s.view(), 'leo')).toEqual(texts('leo_0'))
    let now = 0
    const at = (second: number) => {
      for (; now < second; now += 0.5) s.advance(0.5)
      return s.view()
    }
    const table = [
      [15, 'ines', 'ines_0'], [37.5, 'nuit', 'nuit_0'], [67.5, 'leo', 'leo_1'], [90, 'pub', 'pub_0'],
      [120, 'ines', 'ines_1'], [180, 'leo', 'leo_2'], [225, 'ines', 'ines_2'], [270, 'nuit', 'nuit_1'],
      [315, 'leo', 'leo_3'], [337.5, 'ines', 'ines_3'], [405, 'nuit', 'dernier_appel'],
    ] as const
    for (const [second, thread, knot] of table) {
      expect(said(at(second - 0.5), thread), knot).not.toContain(texts(knot)[0])
      expect(said(at(second), thread), knot).toEqual(expect.arrayContaining(texts(knot)))
    }
  })

  it('proposes both departures once both contacts have written, not before', () => {
    const s = session()
    run(s, 14)
    expect(keys(s)).not.toContain('partir_leo')
    expect(keys(s)).not.toContain('partir_ines')
    run(s, 1)
    expect(keys(s)).toEqual(expect.arrayContaining(['partir_leo', 'partir_ines']))
  })

  it('offers Inès, her photo and the notifications only once they arrived', () => {
    const s = session()
    expect(keys(s)).toEqual(expect.arrayContaining(['leo_ou', 'leo_quand', 'hist', 'vocal', 'carte']))
    for (const key of ['ines_ou', 'ines_arret', 'photo', 'ouvrir_nuit_0']) expect(keys(s)).not.toContain(key)
    run(s, 15)
    expect(keys(s)).toEqual(expect.arrayContaining(['ines_ou', 'ines_arret', 'photo']))
    run(s, 23)
    expect(keys(s)).toContain('ouvrir_nuit_0')
    expect(keys(s)).not.toContain('ouvrir_nuit_1')
    expect(keys(s)).not.toContain('ouvrir_pub_0')
  })
})

describe('actions', () => {
  it('pays a double tap once', () => {
    const s = session()
    s.act('hist')
    const once = s.view()
    expect(() => s.act('hist')).not.toThrow()
    expect(s.view()).toEqual(once)
    expect(once.state.battery).toBe(82)
    expect(once.state.sources).toEqual(['hist'])
  })

  it('ignores a key that is unknown or not offered yet', () => {
    const s = session()
    const before = s.view()
    for (const key of ['nothing', 'photo', 'partir_leo', 'ines_ou']) s.act(key)
    expect(s.view()).toEqual(before)
  })

  it('files each result where it belongs', () => {
    const s = session(false)
    for (const key of ['leo_ou', 'ouvrir_nuit_0']) s.act(key)
    s.act('ines_ou')
    s.act('ouvrir_pub_0')
    expect(said(s.view(), 'leo')).toContain('T\'es où exactement ?')
    expect(said(s.view(), 'ines')).toContain('On s\'est parlé où ?')
    expect(said(s.view(), 'nuit')).toEqual(expect.arrayContaining(texts('nuit_0_ouvert')))
    expect(said(s.view(), 'pub')).toEqual(expect.arrayContaining(texts('pub_0_ouvert')))
    expect(s.view().map).toEqual([])
    for (const [key, thread] of [['hist', 'leo'], ['photo', 'ines']] as const) {
      s.act(key)
      expect(said(s.view(), thread)).toEqual(expect.arrayContaining(texts(`check_${key}`)))
    }
    s.act('carte')
    expect(s.view().map.map((line) => line.text)).toEqual(texts('check_carte'))
  })

  it('files the vocal in Léo\'s thread', () => {
    const s = session()
    s.act('vocal')
    expect(said(s.view(), 'leo')).toEqual(expect.arrayContaining(texts('check_vocal')))
  })

  it('shows but refuses what Éco blocks', () => {
    const s = session()
    run(s, 40)
    s.toggleEco()
    for (const key of ['hist', 'leo_ou', 'ines_ou', 'partir_leo']) {
      expect(option(s, key), key).toMatchObject({ enabled: true })
      expect(option(s, key), key).not.toHaveProperty('reason')
    }
    expect(s.view().confronting.leo).toEqual({ cost: CONFRONT_COST, enabled: true })
    for (const key of ['photo', 'vocal', 'carte', 'ouvrir_nuit_0']) {
      expect(option(s, key), key).toMatchObject({ enabled: false, reason: 'Indisponible en Éco' })
    }
    const before = s.view()
    s.act('photo')
    s.act('ouvrir_nuit_0')
    expect(s.view()).toEqual(before)
  })

  it('shows but refuses what costs the whole battery, except leaving', () => {
    const s = session(false)
    // 82 - 20 - 18 - 12 - 12 - 4 x 4 - 2.
    for (const key of ['carte', 'hist', 'photo', 'vocal', 'leo_ou', 'ines_ou', 'leo_quand', 'leo_attends', 'ouvrir_nuit_0']) s.act(key)
    expect(s.view().state.battery).toBe(2)
    for (const key of ['ines_numero', 'ines_arret']) {
      expect(option(s, key), key).toMatchObject({ enabled: false, reason: 'Pas assez de batterie' })
    }
    expect(s.view().confronting.ines).toEqual({ cost: CONFRONT_COST, enabled: false, reason: 'Pas assez de batterie' })
    expect(option(s, 'partir_leo')).toMatchObject({ enabled: true })
    const before = s.view()
    s.act('ines_arret')
    expect(s.confront('ines', 'I2', 'soiree')).toBe(false)
    expect(s.view()).toEqual(before)
  })

  it.each([true, false])('warns on both departures below their price, and only there, timed: %s', (timed) => {
    const s = session(timed)
    run(s, 15)
    const warnings = () => ['partir_leo', 'partir_ines'].map((key) => option(s, key)!.warning)
    const spending = timed ? ['carte', 'hist', 'photo', 'vocal'] : ['carte', 'hist', 'photo', 'vocal', 'leo_ou']
    for (const key of spending) {
      expect(warnings()).toEqual([undefined, undefined])
      s.act(key)
    }
    expect(warnings()).toEqual([undefined, undefined])
    if (timed) while (s.view().state.battery >= 15) run(s, 1)
    else s.act('ines_ou')
    const warning = 'Ton téléphone s\'éteindra en route.'
    expect(warnings()).toEqual([warning, warning])
    s.toggleEco()
    expect(warnings()).toEqual([warning, warning])
    expect(option(s, 'partir_leo')).toMatchObject({ enabled: true })
  })

  it('changes nothing after the end', () => {
    const s = session()
    run(s, 15)
    s.act('partir_ines')
    const end = s.view()
    expect(end.state.ending).toBe('arnaque')
    expect(end.options).toEqual([])
    for (const key of ['hist', 'leo_ou', 'partir_leo', 'partir_ines']) s.act(key)
    run(s, 100)
    s.toggleEco()
    expect(s.view()).toEqual(end)
  })
})

describe('without a time limit', () => {
  it('starts with both contacts and ignores time', () => {
    const s = session(false)
    const start = s.view()
    expect(start.clock).toBe('23:47')
    expect(said(start, 'leo')).toEqual(texts('leo_0'))
    expect(said(start, 'ines')).toEqual(texts('ines_0'))
    run(s, 600)
    expect(s.view()).toEqual(start)
  })

  it('keeps everything enabled in Éco, at no cost', () => {
    const s = session(false)
    s.act('leo_attends')
    s.toggleEco()
    expect(s.view().state).toMatchObject({ eco: true, battery: 78 })
    for (const key of ['hist', 'photo', 'vocal', 'carte', 'ouvrir_nuit_0']) {
      expect(option(s, key), key).toMatchObject({ enabled: true })
      expect(option(s, key), key).not.toHaveProperty('reason')
    }
    s.act('photo')
    s.toggleEco()
    expect(s.view().state).toMatchObject({ eco: false, sources: ['photo'], battery: 66 })
  })

  it('delivers by number of actions, and never the last call', () => {
    const s = session(false)
    const delivered = () => [
      'nuit_0', 'leo_1', 'pub_0', 'ines_1', 'leo_2', 'ines_2', 'nuit_1', 'leo_3', 'ines_3', 'dernier_appel',
    ].filter((knot) => Object.values(s.view().threads).flat().some((line) => line.text === texts(knot)[0]))
    const steps: [string, string[]][] = [
      ['leo_ou', ['nuit_0', 'leo_1']],
      ['ines_ou', ['ines_1']],
      ['ouvrir_nuit_0', ['pub_0']],
      ['ouvrir_pub_0', ['leo_2']],
      ['leo_attends', ['ines_2']],
      ['ines_numero', ['nuit_1']],
      ['ouvrir_nuit_1', ['leo_3']],
      ['leo_quand', ['ines_3']],
      ['photo', []],
    ]
    expect(delivered()).toEqual([])
    const expected: string[] = []
    for (const [key, knots] of steps) {
      s.act(key)
      expected.push(...knots)
      expect(delivered().sort(), key).toEqual([...expected].sort())
    }
  })

  it('counts a confrontation as an action', () => {
    const s = session(false)
    s.act('hist')
    expect(count(s, 'ines', 'ines_1')).toBe(0)
    s.confront('leo', 'L2', 'famille')
    expect(count(s, 'ines', 'ines_1')).toBe(1)
  })
})

describe.each([true, false])('a source brings the message it is about, timed: %s', (timed) => {
  it.each([['hist', 'leo', 'leo_1', 'L2'], ['photo', 'ines', 'ines_1', 'I1']] as const)('%s', (key, who, knot, point) => {
    const s = session(timed)
    run(s, 15)
    expect(count(s, who, knot)).toBe(0)
    const before = said(s.view(), who).length
    s.act(key)
    // The message first, then what the player asked for.
    expect(said(s.view(), who).slice(before)).toEqual([...texts(knot), ...texts(`check_${key}`)])
    expect(s.view().phrases[who].map(({ id }) => id)).toEqual([point])
    if (timed) run(s, 200)
    else for (const next of ['leo_ou', 'ines_ou', 'leo_attends', 'ines_numero']) s.act(next)
    expect(count(s, who, knot)).toBe(1)
  })

  it('but never twice', () => {
    const s = session(timed)
    run(s, 15)
    if (timed) run(s, 110)
    else for (const next of ['leo_ou', 'ines_ou']) s.act(next)
    for (const key of ['hist', 'photo']) s.act(key)
    expect([count(s, 'leo', 'leo_1'), count(s, 'ines', 'ines_1')]).toEqual([1, 1])
  })
})

describe('phrases and facts', () => {
  it('shows the decor from the start', () => {
    expect(session().view().decor).toEqual(new Story(bus, NIGHT).play('decor'))
  })

  it('hears two phrases with their message, the four others with their question', () => {
    const s = session()
    const heard = () => s.view().state.heard
    run(s, 67)
    expect(heard()).toEqual([])
    run(s, 1)
    expect(heard()).toEqual(['L2'])
    run(s, 52)
    expect(heard()).toEqual(['L2', 'I1'])
    for (const [key, point] of [['leo_ou', 'L1'], ['leo_quand', 'L3'], ['ines_ou', 'I2'], ['ines_arret', 'I3']]) {
      s.act(key)
      expect(heard()).toContain(point)
    }
    for (const key of ['leo_attends', 'ines_numero']) s.act(key)
    expect(heard()).toHaveLength(6)
  })

  it('lists them in the words of the thread, each with its speaker', () => {
    const s = session(false)
    for (const key of ['leo_quand', 'ines_arret', 'leo_ou', 'ines_ou']) s.act(key)
    const { phrases, threads } = s.view()
    expect(phrases.leo.map(({ id }) => id)).toEqual(['L3', 'L2', 'L1'])
    expect(phrases.ines.map(({ id }) => id)).toEqual(['I3', 'I1', 'I2'])
    for (const who of ['leo', 'ines'] as const) {
      for (const { text } of phrases[who]) expect(threads[who]).toContainEqual(expect.objectContaining({ from: who, text }))
    }
  })

  it('lists the facts in the order found, in the words of their source', () => {
    const s = session(false)
    expect(s.view().facts).toEqual([])
    s.act('carte')
    s.act('hist')
    const { facts, map, threads } = s.view()
    expect(facts.map(({ id }) => id))
      .toEqual(['rues', 'niveau', 'position', 'etoiles', 'arret', 'quiz', 'famille', 'chargeur', 'soiree'])
    for (const { source, text } of facts) {
      expect(['carte', 'hist']).toContain(source)
      expect((source === 'carte' ? map : threads.leo).map((line) => line.text)).toContain(text)
    }
  })
})

describe('confronting', () => {
  /** Without a time limit: the history, then where they met. 60 left. */
  const ready = (night = NIGHT, timed = false) => {
    const s = session(timed, night)
    run(s, 15)
    for (const key of ['hist', 'ines_ou']) s.act(key)
    return s
  }

  it('sends both texts and proves the lie, without a word about it', () => {
    const s = ready()
    const before = s.view()
    expect(s.confront('ines', 'I2', 'soiree')).toBe(true)
    const view = s.view()
    expect(view.state).toMatchObject({ proven: ['I2'], battery: before.state.battery - CONFRONT_COST, closed: ['ines'] })
    const added = view.threads.ines.slice(before.threads.ines.length).filter(({ text }) => !texts('ines_1').includes(text))
    expect(added.map(({ from }) => from)).toEqual(['moi', 'moi', 'ines', 'ines'])
    expect(added[0].text).toContain(before.phrases.ines[0].text)
    expect(added[1].text).toContain(before.facts.find(({ id }) => id === 'soiree')!.text)
    expect(added.slice(2).map(({ text }) => text)).toEqual([...texts('esquive_I2'), ...texts('stop_ines')])
    expect(JSON.stringify(view.threads)).not.toMatch(/preuve/i)
  })

  it('pays a double tap once', () => {
    const s = ready()
    s.confront('ines', 'I2', 'soiree')
    const once = s.view()
    expect(s.confront('ines', 'I2', 'soiree')).toBe(false)
    expect(s.view()).toEqual(once)
  })

  it('refuses for free what was not heard, not found, or said by the other one', () => {
    const s = ready()
    const before = s.view()
    const refused: [Contact, PointId, string][] = [
      ['ines', 'I3', 'soiree'], ['ines', 'I2', 'selfie'], ['ines', 'I2', 'nothing'], ['leo', 'I2', 'soiree'],
    ]
    for (const pair of refused) expect(s.confront(...pair)).toBe(false)
    expect(s.view()).toEqual(before)
  })

  it('explains an odd detail, then closes like after any other pair', () => {
    const s = session()
    run(s, 120)
    s.act('photo')
    expect(s.confront('ines', 'I1', 'selfie')).toBe(true)
    expect(said(s.view(), 'ines').slice(-2)).toEqual([...texts('explique_I1'), ...texts('stop_ines')])
    expect(s.view().state).toMatchObject({ proven: [], closed: ['ines'] })
  })

  it.each([
    ['a fact that fits', 'famille', 'accord_leo'], ['an unrelated fact', 'chargeur', 'rapport_leo'],
  ])('closes after %s: one line says so, the invitation holds', (_what, fact, knot) => {
    const s = ready(NIGHT, true)
    run(s, 60)
    s.confront('leo', 'L2', fact)
    expect(said(s.view(), 'leo').slice(-2)).toEqual([texts(knot)[0], ...texts('stop_leo')])
    const before = s.view()
    expect(before.state).toMatchObject({ proven: [], closed: ['leo'], ending: null })
    expect(before.confronting).toEqual({
      leo: { cost: CONFRONT_COST, enabled: false, reason: 'Léo ne répond plus aux accusations' },
      ines: { cost: CONFRONT_COST, enabled: true },
    })
    expect(s.confront('leo', 'L2', 'quiz')).toBe(false)
    expect(s.view()).toEqual(before)
  })

  it('keeps writing, answering and waiting for the player once closed', () => {
    const s = ready(NIGHT, true)
    s.confront('ines', 'I2', 'chargeur')
    expect(s.view().confronting.ines.reason).toBe('Inès ne répond plus aux accusations')
    expect(keys(s)).toEqual(expect.arrayContaining(['ines_arret', 'photo', 'partir_ines', 'partir_leo']))
    s.act('ines_arret')
    expect(s.view().state.heard).toContain('I3')
    run(s, 110)
    expect(said(s.view(), 'ines')).toEqual(expect.arrayContaining(texts('ines_1')))
  })

  it('waits for a contact who has not written yet', () => {
    expect(session().view().confronting).toEqual({
      leo: { cost: CONFRONT_COST, enabled: true },
      ines: { cost: CONFRONT_COST, enabled: false, reason: 'Pas encore de message' },
    })
  })

  it('says when no accusation is left at all', () => {
    const s = new Session({ ...bus, accusations: 1 }, NIGHT, false)
    s.act('hist')
    expect(s.confront('leo', 'L2', 'chargeur')).toBe(true)
    s.act('ines_ou')
    expect(s.view().confronting).toMatchObject({
      leo: { enabled: false, reason: 'Léo ne répond plus aux accusations' },
      ines: { enabled: false, reason: 'Tu n\'as plus d\'accusation' },
    })
    expect(s.confront('ines', 'I2', 'soiree')).toBe(false)
  })

  it('refuses once the night is over', () => {
    const s = ready(NIGHT, true)
    run(s, 450)
    expect(s.view().state.ending).toBe('vu')
    expect(s.confront('ines', 'I2', 'soiree')).toBe(false)
    expect(s.view().confronting.leo.enabled).toBe(false)
  })

  it('goes on with both of them closed', () => {
    const s = ready()
    s.confront('ines', 'I2', 'chargeur')
    s.confront('leo', 'L2', 'chargeur')
    expect(s.view().state).toMatchObject({ closed: ['ines', 'leo'], ending: null })
    s.act('partir_leo')
    expect(s.view().state.ending).toBe('hasard')
  })
})

describe.each([true, false])('endings, timed: %s', (timed) => {
  /** Below the price of the departure. */
  const drain = (s: Session) => {
    if (timed) while (s.view().state.battery >= 15) run(s, 1)
    else for (const key of ['leo_ou', 'leo_quand']) s.act(key)
  }
  const prove = (s: Session) => {
    for (const key of ['hist', 'ines_ou']) s.act(key)
    s.confront('ines', 'I2', 'soiree')
  }

  it.each([
    { ending: 'rentre', to: 'leo', proof: true, dark: false },
    { ending: 'eteint', to: 'leo', proof: true, dark: true },
    { ending: 'hasard', to: 'leo', proof: false, dark: false },
    { ending: 'arnaque', to: 'ines', proof: true, dark: false },
    { ending: 'arnaque', to: 'ines', proof: false, dark: true },
    { ending: 'vu', to: 'leo', proof: false, dark: true },
  ] as const)('$ending, towards $to, proof: $proof, below the price: $dark', ({ ending, to, proof, dark }) => {
    const s = session(timed)
    run(s, 15)
    if (proof) prove(s)
    if (dark) {
      // What is already open or too expensive is refused.
      for (const key of ['carte', 'photo', 'vocal', 'hist']) s.act(key)
      drain(s)
    }
    expect(s.view().state.battery < 15).toBe(dark)
    s.act(`partir_${to}`)
    const walk = new Story(bus, NIGHT).choose('actions', `partir_${to}`).map((line) => line.text)
    const stopped = ending === 'vu' ? texts('ecran_eteint') : []
    const view = s.view()
    expect(view.state).toMatchObject({ ending, proven: proof ? ['I2'] : [] })
    const end = new Story(bus, NIGHT)
    end.play('nuit_0')
    expect(view.epilogue.map((line) => line.text))
      .toEqual([...walk, ...stopped, ...end.play(`fin_${ending}`).map((line) => line.text)])
  })
})

describe('what the story knows at the end', () => {
  /** Night 1 whose endings only say what they were told, and with a second lie. */
  const ink = readFileSync(new URL('../story/bus.ink', import.meta.url), 'utf8')
    .replace(/=== (fin_\w+|ecran_eteint)\n[^]*?\n-> DONE/g, '=== $1\n$1 [{parti}] [{trouves}]\n-> DONE')
  const episode = { ...bus, story: JSON.parse(new Compiler(ink).Compile().ToJson() as string) }
  const night: Night = { ...NIGHT, lies: ['I2', 'L2'], odds: [] }
  const last = (s: Session) => s.view().epilogue.map(({ text }) => text)

  it('is where the player went and how many lies they found', () => {
    for (const [found, to, ending] of [[0, 'leo', 'hasard'], [1, 'leo', 'hasard'], [2, 'leo', 'rentre'], [1, 'ines', 'arnaque']] as const) {
      const s = new Session(episode, night, false)
      for (const key of ['hist', 'ines_ou']) s.act(key)
      if (found > 0) s.confront('ines', 'I2', 'soiree')
      if (found > 1) s.confront('leo', 'L2', 'famille')
      s.act(`partir_${to}`)
      expect(last(s).at(-1)).toBe(`fin_${ending} [${to}] [${found}]`)
      expect(s.view().state).toMatchObject({ went: to, proven: ['I2', 'L2'].slice(0, found) })
    }
  })

  it('comes before the screen goes dark too', () => {
    const s = new Session(episode, night, true)
    run(s, 15)
    for (const key of ['hist', 'carte', 'photo', 'vocal']) s.act(key)
    while (s.view().state.battery >= 15) run(s, 1)
    s.act('partir_leo')
    expect(last(s).slice(-2)).toEqual(['ecran_eteint [leo] [0]', 'fin_vu [leo] [0]'])
  })

  it('is nowhere when time runs out', () => {
    const s = new Session(episode, night, true)
    run(s, 450)
    expect(last(s)).toEqual(['fin_vu [] [0]'])
  })
})

describe('subscribers', () => {
  it('are told after each change and only then', () => {
    const s = session()
    const seen = vi.fn()
    const stop = s.subscribe(seen)
    s.advance(1)
    s.act('hist')
    s.toggleEco()
    expect(seen).toHaveBeenCalledTimes(3)
    expect(seen).toHaveBeenLastCalledWith(s.view())
    s.act('hist')
    s.advance(0)
    s.pause()
    s.advance(1)
    s.resume()
    expect(seen).toHaveBeenCalledTimes(3)
    stop()
    s.toggleEco()
    expect(seen).toHaveBeenCalledTimes(3)
  })

  it('cannot change the session through a view', () => {
    const s = session()
    run(s, 10)
    const before = structuredClone(s.view())
    const view = s.view()
    view.state.battery = 0
    view.state.night.right = 'ines'
    view.state.night.lies.push('L1')
    view.state.proven.push('L1')
    view.state.sources.push('hist')
    view.state.heard.push('L1')
    view.decor.length = 0
    view.facts.push({ id: 'son', source: 'vocal', text: 'x' })
    view.phrases.leo.push({ id: 'L1', text: 'x' })
    view.confronting.leo.enabled = false
    view.state.closed.push('leo')
    view.threads.leo[0].text = 'x'
    view.threads.ines.length = 0
    view.options[0].action = { kind: 'leave', to: 'ines' }
    view.options.length = 0
    expect(s.view()).toEqual(before)
  })
})
