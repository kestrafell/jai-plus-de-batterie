import { describe, expect, it } from 'vitest'
import { pointsTo, type CheckId, type Contact, type Night, type Truth } from '../src/game/rules'
import { Story, type Line, type Option } from '../src/story/story'

const COSTS: Record<CheckId, number> = { hist: 3, photo: 8, vocal: 10, carte: 15, appel: 20 }
const CHECKS = Object.keys(COSTS) as CheckId[]
const NIGHTS: Night[] = (['A', 'B'] as const).flatMap((truth) => CHECKS.map((wrong) => ({ truth, wrong })))
const CONTACTS: Contact[] = ['leo', 'ines']
const THREADS = ['leo', 'ines', 'actions'] as const

// Everything here must read the same whatever the truth is.
const NEUTRAL = [
  'leo_0', 'leo_1', 'leo_2', 'leo_3', 'ines_0', 'ines_1', 'ines_2', 'ines_3',
  'nuit_0', 'nuit_1', 'pub_0', 'dernier_appel',
  'averti_leo', 'averti_ines', 'parti_leo', 'parti_ines', 'chance', 'ecran_eteint',
]
const ENDINGS = ['fin_arnaque', 'fin_rentre', 'fin_eteint', 'fin_vu']
const KNOTS = [
  ...NEUTRAL, ...ENDINGS,
  ...CHECKS.map((id) => `check_${id}`), ...CHECKS.map((id) => `explique_${id}`),
]

const texts = (lines: Line[]) => lines.map((line) => line.text)
const optionsOf = (story: Story) => THREADS.flatMap((thread) => story.options(thread))
const isCheck = (option: Option) => option.action.kind === 'check'

/** Every choice of a night, each made in a fresh story. */
function chooseEach(night: Night) {
  return THREADS.flatMap((thread) =>
    new Story(night).options(thread).map((option) => ({
      thread, option, lines: new Story(night).choose(thread, option.key),
    })))
}

/** All the lines a night can show. */
const allLines = (night: Night) => [
  ...KNOTS.flatMap((knot) => new Story(night).play(knot)),
  ...chooseEach(night).flatMap(({ lines }) => lines),
]

describe.each(NIGHTS)('night $truth, $wrong wrong', (night) => {
  it('prices every option', () => {
    for (const { text, cost, action } of optionsOf(new Story(night))) {
      expect(text).not.toBe('')
      const expected = action.kind === 'check' ? COSTS[action.id] : { reply: 5, accuse: 5, open: 2, leave: 20 }[action.kind]
      expect(cost).toBe(expected)
    }
  })

  it('offers the whole set of options, each in its thread', () => {
    const story = new Story(night)
    const actions = story.options('actions').map((option) => option.action)
    expect(actions).toEqual([
      ...CHECKS.map((id) => ({ kind: 'check', id })),
      ...['nuit_0', 'nuit_1', 'pub_0'].map((id) => ({ kind: 'open', id })),
      ...CONTACTS.map((to) => ({ kind: 'leave', to })),
    ])
    for (const to of CONTACTS) {
      const own = story.options(to).map((option) => option.action)
      expect(own.filter((action) => action.kind === 'reply')).toEqual(Array(3).fill({ kind: 'reply', to }))
      expect(own.filter((action) => action.kind === 'accuse')).toEqual(Array(2).fill({ kind: 'accuse', to }))
      expect(own).toHaveLength(5)
    }
    const keys = optionsOf(story).map((option) => option.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('has text in every knot and behind every option', () => {
    for (const knot of KNOTS) expect(new Story(night).play(knot).length, knot).toBeGreaterThan(0)
    for (const { option, lines } of chooseEach(night)) expect(lines.length, option.key).toBeGreaterThan(0)
    for (const { text } of allLines(night)) expect(text.trim()).not.toBe('')
  })

  it('shows a check the way its clue points', () => {
    for (const id of CHECKS) {
      const right = (truth: Truth): Night => ({ truth, wrong: CHECKS.find((other) => other !== id)! })
      const read = (from: Night) => new Story(from).play(`check_${id}`)
      const points = pointsTo(night, id)
      expect(read(night)).toEqual(read(right(points)))
      expect(texts(read(night))).not.toEqual(texts(read(right(points === 'A' ? 'B' : 'A'))))
    }
  })

  it('plays the same check from its option', () => {
    for (const { option, lines } of chooseEach(night).filter(({ option }) => isCheck(option))) {
      expect(lines).toEqual(new Story(night).play(`check_${option.key}`))
    }
  })

  it('captions the clue of each sound check', () => {
    const clues = {
      vocal: { A: /écho de parking/, B: /même klaxon/ },
      appel: { A: /respiration essoufflée/, B: /appel refusé/ },
    }
    for (const id of ['vocal', 'appel'] as const) {
      const lines = new Story(night).play(`check_${id}`)
      const captions = lines.map((line) => line.caption ?? '').join(' ')
      const points = pointsTo(night, id)
      expect(captions).toMatch(clues[id][points])
      expect(captions).not.toMatch(clues[id][points === 'A' ? 'B' : 'A'])
      for (const { text, caption } of lines) {
        if (/klaxon/i.test(text)) expect(caption, text).toMatch(/klaxon/)
      }
    }
  })

  it('signs messages with their sender', () => {
    for (const to of CONTACTS) {
      for (const n of [0, 1, 2, 3]) {
        for (const line of new Story(night).play(`${to}_${n}`)) expect(line.from).toBe(to)
      }
      expect(new Story(night).play(`averti_${to}`)[0].from).toBe(to)
      for (const { lines, option } of chooseEach(night).filter(({ thread }) => thread === to)) {
        expect(lines[0]).toEqual({ from: 'moi', text: option.text })
        for (const line of lines.slice(1)) expect(line.from).toBe(to)
        expect(lines.length).toBeGreaterThan(1)
      }
    }
    expect(new Story(night).play('nuit_0')[0].from).toBe('nuit')
    expect(new Story(night).play('pub_0')[0].from).toBe('pub')
  })

  it('keeps « chef » for the history', () => {
    const knots = KNOTS.filter((knot) => knot !== 'check_hist' && knot !== 'explique_hist')
    const lines = [
      ...knots.flatMap((knot) => new Story(night).play(knot)),
      ...chooseEach(night).filter(({ option }) => option.key !== 'hist').flatMap(({ lines }) => lines),
    ]
    for (const { text, caption } of lines) expect(`${text} ${caption ?? ''}`).not.toMatch(/chef/i)
  })

  it('compares only the times Léo was looking for the player', () => {
    const history = texts(new Story(night).play('check_hist')).join(' ')
    expect(history).toMatch(/cherch/)
    expect(history).not.toMatch(/ce soir/i)
  })

  it('has no em dash and no leftover markup', () => {
    for (const { text, caption } of allLines(night)) expect(text + (caption ?? '')).not.toMatch(/[—#{}]/)
  })
})

describe('across the two truths', () => {
  it.each(CHECKS)('explains a wrong %s differently', (wrong) => {
    const read = (truth: Truth) => texts(new Story({ truth, wrong }).play(`explique_${wrong}`))
    expect(read('A')).not.toEqual(read('B'))
  })

  it('gives nothing away outside the checks', () => {
    const read = (night: Night) => [
      ...NEUTRAL.map((knot) => new Story(night).play(knot)),
      ...chooseEach(night).filter(({ option }) => !isCheck(option)),
    ]
    for (const night of NIGHTS) expect(read(night)).toEqual(read(NIGHTS[0]))
    for (const night of NIGHTS) expect(optionsOf(new Story(night))).toEqual(optionsOf(new Story(NIGHTS[0])))
  })

  it('fits the scam to the liar', () => {
    const scam = (truth: Truth) => texts(new Story({ truth, wrong: 'hist' }).play('fin_arnaque')).join(' ')
    expect(scam('A')).toMatch(/arrêt.*4,90 €/)
    expect(scam('B')).toMatch(/parking.*4,90 €/)
    // The phone may be out by then, so nothing can arrive on it.
    expect(scam('B')).not.toMatch(/message/i)
  })
})

describe('reading', () => {
  const night: Night = { truth: 'A', wrong: 'hist' }

  it('keeps the fixed lines', () => {
    const story = new Story(night)
    expect(texts(story.play('leo_0'))).toEqual(['Je suis en bas du parking, bouge pas.'])
    expect(texts(story.play('ines_0'))).toEqual([
      "c'est inès, de la soirée", "viens à l'arrêt observatoire, le N4 passe encore",
    ])
    expect(texts(story.play('chance'))).toEqual(['Tu as eu de la chance.'])
  })

  it('credits Nuit+ at the end only once one of its notices has come', () => {
    const story = new Story({ truth: 'B', wrong: 'hist' })
    expect(texts(story.play('fin_rentre')).join(' ')).not.toMatch(/Nuit\+/)
    story.play('nuit_0')
    expect(texts(story.play('fin_rentre')).join(' ')).toMatch(/Le N4 arrive\. Nuit\+ avait raison/)
  })

  it('makes a call that is answered speak for Léo', () => {
    const call = texts(new Story(night).play('check_appel')).join(' ')
    expect(call).toMatch(/Ça décroche tout de suite\. Il souffle/)
    expect(call).toMatch(/Quelqu'un qui se cache n'aurait pas décroché\./)
  })

  it('uses an option once and leaves the other threads alone', () => {
    const story = new Story(night)
    const [first, ...rest] = story.options('leo')
    const ines = story.options('ines')
    const actions = story.options('actions')
    story.choose('leo', first.key)
    expect(story.options('leo')).toEqual(rest)
    expect(story.options('ines')).toEqual(ines)
    expect(story.options('actions')).toEqual(actions)
    expect(() => story.choose('leo', first.key)).toThrow(first.key)
  })

  it('keeps options while messages arrive, down to the last one', () => {
    const story = new Story(night)
    for (const thread of THREADS) {
      for (let left = story.options(thread); left.length > 0; left = left.slice(1)) {
        story.play('leo_1')
        expect(story.options(thread)).toEqual(left)
        story.choose(thread, left[0].key)
      }
      expect(story.options(thread)).toEqual([])
    }
  })
})
