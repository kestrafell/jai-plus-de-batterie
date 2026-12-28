import { describe, expect, it } from 'vitest'
import { coloc } from '../../src/episodes/coloc'
import type { Contact } from '../../src/episodes/types'
import { Session } from '../../src/game/session'
import { wait } from '../players'

// Jeanne's phone is an hour ahead: she hid the key first, and Idriss last.
const NIGHT = 'coloc-2210-2150-2220-J-avance-0'
const JEANNE_AHEAD = coloc.parseNight(NIGHT)!
const start = (timed = false) => new Session(coloc, JEANNE_AHEAD, timed)
const find = (session: Session) => {
  session.act('cour')
  return session.confront('jeanne', 'HJ', 'affiche')
}
const leave = (session: Session, to: Contact) => {
  session.act(`partir_${to}`)
  const { state, epilogue } = session.view()
  return { ending: state.ending, told: epilogue.map(({ text }) => text).join(' ') }
}

describe('a night at the flat', () => {
  it('starts with the three hours, each with its phrase, ten minutes before midnight', () => {
    const { phrases, facts, clock } = start().view()
    expect(Object.values(phrases).map((said) => said.map(({ id }) => id))).toEqual([['HM'], ['HJ'], ['HI']])
    expect(facts).toEqual([])
    expect(clock).toBe('23:50')
  })

  it('goes through midnight without ever reading 24:00', () => {
    const session = start(true)
    const clocks = new Set<string>()
    while (!session.view().state.ending) {
      clocks.add(session.view().clock)
      wait(session, 5)
    }
    expect([...clocks].at(0)).toBe('23:50')
    expect(clocks).toContain('00:05')
    expect([...clocks].join()).not.toMatch(/24:|undefined|NaN/)
    expect(session.view()).toMatchObject({ clock: '00:15', state: { ending: 'vu' } })
  })

  it('takes one single thing in all, whatever it brings, and never calls it an accusation', () => {
    const session = start()
    session.act('tram')
    expect(session.confront('malo', 'HM', 'tram')).toBe(true)
    expect(find(session)).toBe(false)
    const { confronting, state } = session.view()
    expect(state.proven).toEqual([])
    for (const who of ['malo', 'jeanne', 'idriss']) expect(confronting[who]).toMatchObject({ enabled: false, reason: 'Tu as fait ton envoi' })
  })
})

describe('the ends of the flat', () => {
  it('the phone found, then the right place: home', () => {
    const session = start()
    expect(find(session)).toBe(true)
    expect(session.view().state.proven).toEqual(['HJ'])
    expect(leave(session, 'idriss')).toMatchObject({ ending: 'rentre', told: expect.stringContaining('mouchoir') })
  })

  it('the same with little battery left: home in the dark', () => {
    const session = start(true)
    wait(session, 20)
    find(session)
    for (const { id } of coloc.sources) session.act(id)
    // The time left is enough to fall below the price of the way home.
    wait(session, Math.ceil((session.view().state.battery - 5) / 0.1))
    expect(leave(session, 'idriss')).toMatchObject({ ending: 'eteint', told: expect.stringContaining('Ton écran s\'éteint') })
  })

  it('the right place by luck: home without knowing whose phone', () => {
    expect(leave(start(), 'idriss')).toMatchObject({ ending: 'hasard', told: expect.stringContaining('Tu ne sais pas lequel') })
  })

  it('the wrong place, even with the phone found: a scene there', () => {
    expect(leave(start(), 'malo')).toMatchObject({ ending: 'arnaque', told: expect.stringContaining('chats') })
    expect(leave(start(), 'jeanne')).toMatchObject({ ending: 'arnaque', told: expect.stringContaining('banane') })
    const session = start()
    find(session)
    expect(leave(session, 'malo')).toMatchObject({ ending: 'arnaque', told: expect.stringContaining('chats') })
    expect(coloc.look.reveal(JEANNE_AHEAD, session.view().state.proven)).toHaveLength(1)
  })
})
