import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { surprise } from '../../src/episodes/surprise'
import { EXCUSES } from '../../src/episodes/surprise/nights'
import type { ExcuseId, Night } from '../../src/episodes/types'
import { Story } from '../../src/story/story'
import { ANY_NIGHT } from './players'

const NIGHT = surprise.parseNight(ANY_NIGHT)!
const FACTS = Object.keys(surprise.facts)
const questionOf = (fact: string) => fact.split('_').at(-1)!
const withValues = (values: Record<string, string>): Night => ({ ...NIGHT, values: { ...NIGHT.values, ...values } })
const textOf = (fact: string, excuse: ExcuseId) => new Story(surprise, withValues({ [fact]: excuse })).factText(surprise.facts[fact].source, fact)

const INK = readFileSync(new URL('../../story/surprise.ink', import.meta.url), 'utf8')
const KNOTS = new Map([...INK.matchAll(/^=== (\w+)\n(.*?)(?=^===|(?![^]))/gms)].map(([, knot, body]) => [knot, body.replace(/^\/\/.*$/gm, '')]))
const reading = (names: RegExp) => [...KNOTS].filter(([, body]) => names.test(body)).map(([knot]) => knot).sort()

describe('what the texts can know', () => {
  it('is never which excuse holds: the story is not given it', () => {
    for (const text of ['ines_0', 'salon_0', 'refuser', 'jamais_envoye', ...surprise.sources.map(({ id }) => `check_${id}`)]) {
      const told = (truth: Record<string, string>) => new Story(surprise, { ...NIGHT, truth }).play(text)
      expect(told({})).toEqual(told(NIGHT.truth!))
    }
  })

  it('is each fact in one single place, and the unsent message in its own', () => {
    expect(reading(/\bphoto_lieu\b/)).toEqual(['check_photo'])
    expect(reading(/\bmessage_(lieu|retour)\b/)).toEqual(['check_capture'])
    expect(reading(/\bvocal_bruit\b/)).toEqual(['check_vocal'])
    expect(reading(/\bplan_\w+_(bruit|retour)\b/)).toEqual(['check_plan'])
    expect(reading(/\bjamais\b(?=\s*:)/)).toEqual(['jamais_envoye'])
  })
})

describe('the facts', () => {
  it('are exactly those of the rules, each from its source, with a text for each excuse', () => {
    for (const { id } of surprise.sources) {
      const own = new Story(surprise, NIGHT).play(`check_${id}`).flatMap(({ fact }) => fact ?? [])
      expect(own.sort()).toEqual(FACTS.filter((fact) => surprise.facts[fact].source === id).sort())
    }
    for (const fact of FACTS) {
      expect(new Set(EXCUSES[questionOf(fact)].map((excuse) => textOf(fact, excuse))).size, fact).toBe(3)
    }
  })

  it('of the map are the same three notices for every place, in the same order', () => {
    const without = (text: string) => text.replace(/^[^,]+/, '')
    for (const question of ['bruit', 'retour']) for (const excuse of EXCUSES[question]) {
      expect(new Set(EXCUSES.lieu.map((place) => without(textOf(`plan_${place}_${question}`, excuse)))).size).toBe(1)
    }
  })
})

describe('the answers', () => {
  it('are always offered in the same order, free, with a phrase of the player that has no gender', () => {
    const story = new Story(surprise, NIGHT)
    const options = story.options('ines')
    expect(options.map(({ key }) => key)).toEqual(Object.values(EXCUSES).flat())
    expect(new Set(options.map(({ cost }) => cost))).toEqual(new Set([0]))
    for (const { key } of options) expect(story.choose('ines', key).map(({ from }) => from), key).toEqual(['moi'])
  })

  it('bring the same words from Inès whichever excuse held', () => {
    for (const { id } of surprise.ask!.questions) expect(KNOTS.get(`tient_${id}`)).not.toMatch(/\{/)
  })

  it('and the four sources have one price: none looks better', () => {
    const prices = new Story(surprise, NIGHT).options('actions').filter(({ action }) => action.kind === 'check').map(({ cost }) => cost)
    expect(prices).toHaveLength(4)
    expect(new Set(prices).size).toBe(1)
    // Trying costs no less than checking.
    expect(surprise.ask!.price).toBeGreaterThanOrEqual(prices[0])
  })
})

it('the unsent message says that it was not sent, whatever it is about', () => {
  for (const unsent of Object.values(EXCUSES).flat()) {
    const [line, ...rest] = new Story(surprise, withValues({ jamais: unsent })).play('jamais_envoye')
    expect(rest).toEqual([])
    expect(line).toMatchObject({ from: 'leo', text: expect.stringMatching(/^j'ai failli écrire à Inès .* rien envoyé$/) })
    expect(line.fact).toBeUndefined()
  }
})
