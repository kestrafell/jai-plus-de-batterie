import { describe, expect, it, vi } from 'vitest'
import type { Night } from '../src/game/rules'
import { Session, type View } from '../src/game/session'
import { Story } from '../src/story/story'

const NIGHT: Night = { truth: 'A', wrong: 'hist' }

const session = (timed = true, night = NIGHT) => new Session(night, timed)

function run(s: Session, seconds: number) {
  for (let i = 0; i < seconds; i++) s.advance(1)
}

const texts = (knot: string, night = NIGHT) => new Story(night).play(knot).map((line) => line.text)
const said = (view: View, thread: keyof View['threads']) => view.threads[thread].map((line) => line.text)
const keys = (s: Session) => s.view().options.map((option) => option.key)
const option = (s: Session, key: string) => s.view().options.find((o) => o.key === key)
/** How many of the lines of this knot's first sentence are in the thread. */
const count = (s: Session, thread: keyof View['threads'], knot: string) =>
  said(s.view(), thread).filter((text) => text === texts(knot)[0]).length

describe('clock', () => {
  it('runs five game seconds per real second', () => {
    const s = session()
    expect(s.view().clock).toBe('23:47')
    run(s, 180)
    expect(s.view().clock).toBe('00:02')
  })

  it('stops at 00:12 on an unseen message, then explains the wrong clue', () => {
    const s = session()
    s.toggleEco()
    run(s, 320)
    const view = s.view()
    expect(view.clock).toBe('00:12')
    expect(view.state.ending).toBe('vu')
    expect(view.options).toEqual([])
    expect(view.epilogue.map((line) => line.text)).toEqual([...texts('fin_vu'), ...texts('explique_hist')])
  })

  it('counts at most one second per call', () => {
    const s = session()
    s.advance(600)
    expect(s.view().state.elapsed).toBe(1)
    expect(s.view().state.battery).toBeCloseTo(99.65)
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
    for (let i = 0; i < 100; i++) s.advance(0.1)
    expect(said(s.view(), 'ines')).toEqual(texts('ines_0'))
  })
})

describe('arrivals', () => {
  it('delivers each message at its time', () => {
    const s = session()
    s.toggleEco()
    expect(said(s.view(), 'leo')).toEqual(texts('leo_0'))
    let now = 0
    const at = (second: number) => (run(s, second - now), now = second, s.view())
    const table = [
      [10, 'ines', 'ines_0'], [25, 'nuit', 'nuit_0'], [45, 'leo', 'leo_1'], [60, 'pub', 'pub_0'],
      [80, 'ines', 'ines_1'], [120, 'leo', 'leo_2'], [150, 'ines', 'ines_2'], [180, 'nuit', 'nuit_1'],
      [210, 'leo', 'leo_3'], [225, 'ines', 'ines_3'], [270, 'nuit', 'dernier_appel'],
    ] as const
    for (const [second, thread, knot] of table) {
      expect(said(at(second - 1), thread), knot).not.toContain(texts(knot)[0])
      expect(said(at(second), thread), knot).toEqual(expect.arrayContaining(texts(knot)))
    }
  })

  it('proposes both departures once both contacts have written, not before', () => {
    const s = session()
    run(s, 9)
    expect(keys(s)).not.toContain('partir_leo')
    expect(keys(s)).not.toContain('partir_ines')
    run(s, 1)
    expect(keys(s)).toEqual(expect.arrayContaining(['partir_leo', 'partir_ines']))
  })

  it('offers Inès, her photo and the notifications only once they arrived', () => {
    const s = session()
    expect(keys(s)).toEqual(expect.arrayContaining(['leo_ou', 'leo_prouve', 'hist', 'vocal', 'carte', 'appel']))
    for (const key of ['ines_ou', 'ines_robot', 'photo', 'ouvrir_nuit_0']) expect(keys(s)).not.toContain(key)
    run(s, 10)
    expect(keys(s)).toEqual(expect.arrayContaining(['ines_ou', 'ines_robot', 'photo']))
    run(s, 15)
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
    expect(once.state.battery).toBe(97)
    expect(once.state.checks).toEqual(['hist'])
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

  it.each(['vocal', 'appel'])('files the %s in Léo\'s thread', (key) => {
    const s = session()
    s.act(key)
    expect(said(s.view(), 'leo')).toEqual(expect.arrayContaining(texts(`check_${key}`)))
  })

  it('shows but refuses what Éco blocks', () => {
    const s = session()
    run(s, 10)
    s.toggleEco()
    expect(option(s, 'hist')).toMatchObject({ enabled: true })
    expect(option(s, 'hist')).not.toHaveProperty('reason')
    for (const key of ['photo', 'vocal', 'carte', 'appel']) {
      expect(option(s, key)).toMatchObject({ enabled: false, reason: 'Indisponible en Éco' })
    }
    const before = s.view()
    s.act('photo')
    expect(s.view()).toEqual(before)
  })

  it('shows but refuses what costs the whole battery, except leaving', () => {
    const s = session(false)
    // 60 - 20 - 15 - 10 - 8 - 5 = 2: even a notification, priced 2, is out of reach.
    for (const key of ['appel', 'carte', 'vocal', 'photo']) s.act(key)
    s.act('leo_ou')
    expect(s.view().state.battery).toBe(2)
    for (const key of ['hist', 'ines_ou', 'ines_robot', 'ouvrir_nuit_0']) {
      expect(option(s, key), key).toMatchObject({ enabled: false, reason: 'Pas assez de batterie' })
    }
    expect(option(s, 'partir_leo')).toMatchObject({ enabled: true })
    const before = s.view()
    s.act('ines_ou')
    expect(s.view()).toEqual(before)
  })

  it('warns on the first accusation and loses the contact on the second', () => {
    const s = session()
    s.toggleEco()
    run(s, 10)
    s.act('leo_prouve')
    expect(count(s, 'leo', 'averti_leo')).toBe(1)
    expect(count(s, 'leo', 'parti_leo')).toBe(0)
    s.act('leo_pas_leo')
    expect(count(s, 'leo', 'averti_leo')).toBe(1)
    expect(said(s.view(), 'leo').slice(-2)).toEqual(texts('parti_leo'))
    for (const key of ['leo_ou', 'leo_attends', 'appel', 'partir_leo']) expect(keys(s)).not.toContain(key)
    expect(keys(s)).toEqual(expect.arrayContaining(['partir_ines', 'hist', 'vocal', 'carte']))
    const thread = said(s.view(), 'leo')
    run(s, 300)
    expect(said(s.view(), 'leo')).toEqual(thread)
  })

  it('ends on an unseen message when both contacts are gone, even without a time limit', () => {
    const s = session(false)
    for (const key of ['leo_prouve', 'leo_pas_leo', 'ines_robot', 'ines_arnaque']) s.act(key)
    const view = s.view()
    expect(view.state.ending).toBe('vu')
    expect(said(view, 'ines').slice(-2)).toEqual(texts('parti_ines'))
    expect(view.epilogue.map((line) => line.text)).toEqual([...texts('fin_vu'), ...texts('explique_hist')])
  })

  it('opens the epilogue with the walk, then the end, the luck and the wrong clue', () => {
    const s = session(false)
    s.act('partir_leo')
    const walk = new Story(NIGHT).choose('actions', 'partir_leo').map((line) => line.text)
    expect(walk.length).toBeGreaterThan(0)
    expect(s.view().state).toMatchObject({ ending: 'rentre', lucky: true })
    expect(s.view().epilogue.map((line) => line.text))
      .toEqual([...walk, ...texts('fin_rentre'), ...texts('chance'), ...texts('explique_hist')])
  })

  it.each([
    { proven: true, before: ['appel', 'carte', 'photo'], ending: 'eteint' },
    { proven: false, before: ['appel', 'hist', 'leo_ou', 'leo_attends', 'ines_ou', 'ines_numero'], ending: 'vu' },
  ])('leaves for the right place with less than the price, proof: $proven', ({ before, ending }) => {
    const s = session(false)
    for (const key of before) s.act(key)
    const { battery } = s.view().state
    expect(battery).toBe(17)
    expect(battery).toBeLessThan(option(s, 'partir_leo')!.cost)
    s.act('partir_leo')
    expect(s.view().state).toMatchObject({ ending, battery: 0, lucky: false })
  })

  it.each([true, false])('warns on both departures below their price, and only there, timed: $0', (timed) => {
    const s = session(timed)
    run(s, 10)
    const warnings = () => ['partir_leo', 'partir_ines'].map((key) => option(s, key)!.warning)
    for (const key of ['appel', 'hist', 'leo_ou', 'leo_attends', 'ines_ou']) {
      expect(warnings()).toEqual([undefined, undefined])
      s.act(key)
    }
    if (timed) while (s.view().state.battery >= 20) run(s, 1)
    else s.act('ines_numero')
    const warning = 'Ton téléphone s\'éteindra en route.'
    expect(warnings()).toEqual([warning, warning])
    s.toggleEco()
    expect(warnings()).toEqual([warning, warning])
    expect(option(s, 'partir_leo')).toMatchObject({ enabled: true })
  })

  it('says why a walk without a proof stops on the way', () => {
    const s = session(false)
    for (const key of ['appel', 'hist', 'leo_ou', 'leo_attends', 'ines_ou', 'ines_numero', 'partir_leo']) s.act(key)
    const walk = new Story(NIGHT).choose('actions', 'partir_leo').map((line) => line.text)
    expect(s.view().epilogue.map((line) => line.text)).toEqual([
      ...walk, 'Ton écran s\'éteint en route. Sans preuve, tu n\'oses pas continuer.',
      ...texts('fin_vu'), ...texts('explique_hist'),
    ])
  })

  it('changes nothing after the end', () => {
    const s = session()
    run(s, 10)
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

  it('keeps every check enabled in Éco, at no cost', () => {
    const s = session(false)
    s.toggleEco()
    expect(s.view().state).toMatchObject({ eco: true, battery: 60 })
    for (const key of ['hist', 'photo', 'vocal', 'carte', 'appel']) {
      expect(option(s, key), key).toMatchObject({ enabled: true })
      expect(option(s, key), key).not.toHaveProperty('reason')
    }
    s.act('photo')
    expect(s.view().state).toMatchObject({ checks: ['photo'], battery: 52 })
    s.toggleEco()
    expect(s.view().state).toMatchObject({ eco: false, battery: 52 })
  })

  it('delivers by number of actions, and never the last call', () => {
    const s = session(false)
    const delivered = () => [
      'nuit_0', 'leo_1', 'pub_0', 'ines_1', 'leo_2', 'ines_2', 'nuit_1', 'leo_3', 'ines_3', 'dernier_appel',
    ].filter((knot) => Object.values(s.view().threads).flat().some((line) => line.text === texts(knot)[0]))
    const steps: [string, string[]][] = [
      ['hist', ['nuit_0']],
      ['leo_ou', ['leo_1']],
      ['ines_ou', ['pub_0']],
      ['ouvrir_nuit_0', ['ines_1']],
      ['ouvrir_pub_0', ['leo_2']],
      ['leo_attends', ['ines_2']],
      ['ines_numero', ['nuit_1']],
      ['ouvrir_nuit_1', ['leo_3']],
      ['ines_bus', ['ines_3']],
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
    view.state.night.truth = 'B'
    view.state.checks.push('hist')
    view.state.patience.leo = 0
    view.threads.leo[0].text = 'x'
    view.threads.ines.length = 0
    view.options[0].action = { kind: 'leave', to: 'ines' }
    view.options.length = 0
    expect(s.view()).toEqual(before)
  })
})
