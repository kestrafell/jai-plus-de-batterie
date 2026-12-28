import { describe, expect, it } from 'vitest'
import { festival } from '../../src/episodes/festival'
import type { Contact, PointId } from '../../src/episodes/types'
import { isProven } from '../../src/game/rules'
import { Session } from '../../src/game/session'
import { questionsOf, wait } from '../players'

const { points, facts } = festival
const start = (code: string, timed = false) => new Session(festival, festival.parseNight(code)!, timed)
const accuse = (session: Session, point: PointId, fact = points[point].lyingFact) => {
  const { byPoint } = questionsOf(festival)
  if (byPoint[point]) session.act(byPoint[point])
  session.act(facts[fact].source)
  return session.confront(points[point].speaker, point, fact)
}
const leave = (session: Session, to: Contact) => {
  session.act(`partir_${to}`)
  const { state, epilogue } = session.view()
  return { ending: state.ending, told: epilogue.map(({ text }) => text).join(' ') }
}

const NIGHT = 'festival-Z-VK-TF-0-111111'

describe('a night at the festival', () => {
  it('starts with the three offers, each with its phrase, and all the facts still to find', () => {
    const { phrases, facts: found, clock } = start(NIGHT).view()
    expect(Object.values(phrases).map((said) => said.map(({ id }) => id))).toEqual([['TZ'], ['VK'], ['NF']])
    expect(found).toEqual([])
    expect(clock).toBe('02:10')
  })

  it('has everyone\'s offer within twenty seconds, and ends before the first shuttle', () => {
    const session = start(NIGHT, true)
    wait(session, 20)
    expect(session.view().state.arrived).toEqual({ zoe: true, karim: true, info: true })
    wait(session, 429)
    expect(session.view()).toMatchObject({ clock: '02:34', state: { ending: null } })
    wait(session, 1)
    expect(session.view()).toMatchObject({ clock: '02:35', state: { ending: 'vu' } })
  })

  it('takes two accusations in all, one per person, whatever they bring', () => {
    const session = start(NIGHT)
    expect(accuse(session, 'TZ')).toBe(true)
    expect(accuse(session, 'PZ')).toBe(false)
    expect(session.view().confronting.zoe.reason).toBe('Zoé ne répond plus aux accusations')
    expect(accuse(session, 'VK')).toBe(true)
    expect(accuse(session, 'TF')).toBe(false)
    expect(session.view().confronting.info.reason).toBe('Tu n\'as plus d\'accusation')
    expect(session.view().state.proven).toEqual(['VK'])
  })
})

describe('the ends of the festival', () => {
  it('both unmasked, the right person: home', () => {
    const session = start(NIGHT)
    accuse(session, 'VK')
    accuse(session, 'TF')
    expect(isProven(session.view().state)).toBe(true)
    expect(leave(session, 'zoe')).toMatchObject({ ending: 'rentre', told: expect.stringContaining('Zoé') })
  })

  it('both unmasked with little battery left: home in the dark', () => {
    const session = start(NIGHT, true)
    wait(session, 20)
    accuse(session, 'VK')
    accuse(session, 'TF')
    for (const { id } of festival.sources) session.act(id)
    // The time left is enough to fall below the price of the way home.
    wait(session, Math.ceil((session.view().state.battery - 11) / 0.1))
    expect(leave(session, 'zoe')).toMatchObject({ ending: 'eteint', told: expect.stringContaining('Ton écran s\'éteint') })
  })

  it('one or none unmasked, the right person: home without knowing, and told what is missing', () => {
    expect(leave(start(NIGHT), 'zoe')).toMatchObject({ ending: 'hasard', told: expect.stringContaining('rien pu prouver') })
    const session = start(NIGHT)
    accuse(session, 'VK')
    expect(leave(session, 'zoe')).toMatchObject({ ending: 'hasard', told: expect.stringContaining('Il en restait une autre') })
  })

  it('towards someone absent: a scene for the place, even with both unmasked', () => {
    expect(leave(start(NIGHT), 'karim')).toMatchObject({ ending: 'arnaque', told: expect.stringContaining('parking nord est vide') })
    expect(leave(start('festival-K-TZ-NF-0-111111'), 'zoe')).toMatchObject({ ending: 'arnaque', told: expect.stringContaining('Ce n\'est pas la tienne') })
    const session = start(NIGHT)
    accuse(session, 'VK')
    accuse(session, 'TF')
    expect(leave(session, 'info')).toMatchObject({ ending: 'arnaque', told: expect.stringContaining('4,90 €') })
  })

  it('towards someone absent with an empty battery: the same scenes, none of which needs a phone', () => {
    for (const [code, to, told] of [
      [NIGHT, 'karim', 'Un mot est coincé'], ['festival-K-TZ-NF-0-111111', 'zoe', 'Ce n\'est pas la tienne'], [NIGHT, 'info', '4,90 €'],
    ] as const) {
      const session = start(code, true)
      wait(session, 20)
      for (const { id } of festival.sources) session.act(id)
      wait(session, Math.ceil((session.view().state.battery - 5) / 0.1))
      const end = leave(session, to)
      expect(session.view().state.battery).toBe(0)
      expect(end).toMatchObject({ ending: 'arnaque', told: expect.stringContaining(told) })
      expect(end.told).not.toMatch(/téléphone|vibre/)
    }
  })

  it.each([
    ['festival-F-VZ-VK-0-111111', 'info', ['VZ', 'VK']],
    ['festival-K-TZ-TF-0-222222', 'karim', ['TZ', 'TF']],
    ['festival-Z-NK-NF-0-121212', 'zoe', ['NK', 'NF']],
  ] as const)('two people wrong together are unmasked by one fact, and the end has both: %s', (code, right, lies) => {
    const session = start(code)
    for (const lie of lies) accuse(session, lie)
    const { state, phrases, facts: found } = session.view()
    expect(state.sources).toHaveLength(1)
    // All that the end screen puts side by side.
    for (const lie of lies) {
      expect(phrases[points[lie].speaker].map(({ id }) => id)).toContain(lie)
      expect(found.map(({ id }) => id)).toContain(points[lie].lyingFact)
    }
    expect(leave(session, right).ending).toBe('rentre')
  })
})
