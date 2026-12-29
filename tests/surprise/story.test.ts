import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { surprise } from '../../src/episodes/surprise'
import { EXCUSES, LANDMARKS } from '../../src/episodes/surprise/nights'
import type { ExcuseId, Night } from '../../src/episodes/types'
import { Story } from '../../src/story/story'
import { ANY_NIGHT } from './players'

const NIGHT = surprise.parseNight(ANY_NIGHT)!
const FACTS = Object.keys(surprise.facts)
/** What a fact can be about: a landmark, a noise or a way back. */
const valuesOf = (fact: string) => (/_(repere|porte)$/.test(fact) ? LANDMARKS : EXCUSES[fact.split('_').at(-1)!])
const withValues = (values: Record<string, string>): Night => ({ ...NIGHT, values: { ...NIGHT.values, ...values } })
const textOf = (fact: string, excuse: ExcuseId) => new Story(surprise, withValues({ [fact]: excuse })).factText(surprise.facts[fact].source, fact)

const INK = readFileSync(new URL('../../story/surprise.ink', import.meta.url), 'utf8')
const KNOTS = new Map([...INK.matchAll(/^=== (?:function )?(\w+)(?:\(\))?\n(.*?)(?=^===|(?![^]))/gms)].map(([, knot, body]) => [knot, body.replace(/^\/\/.*$/gm, '')]))
const reading = (names: RegExp) => [...KNOTS].filter(([, body]) => names.test(body)).map(([knot]) => knot).sort()

describe('what the texts can know', () => {
  it('is never which excuse holds: the story is not given it', () => {
    for (const text of ['ines_0', 'salon_0', 'refuser', 'jamais_envoye', ...surprise.sources.map(({ id }) => `check_${id}`)]) {
      const told = (truth: Record<string, string>) => new Story(surprise, { ...NIGHT, truth }).play(text)
      expect(told({})).toEqual(told(NIGHT.truth!))
    }
  })

  it('is each fact in one single place, and the unsent message in its own', () => {
    expect(reading(/\bphoto_repere\b/)).toEqual(['check_photo'])
    expect(reading(/\bmessage_(repere|retour)\b/)).toEqual(['check_capture'])
    expect(reading(/\bvocal_bruit\b/)).toEqual(['check_vocal'])
    expect(reading(/\bplan_\w+_(porte|bruit|retour)\b/)).toEqual(['check_plan'])
    expect(reading(/\bjamais\b(?=\s*:)/)).toEqual(['ragot'])
    expect(reading(/\bragot\(\)/)).toEqual(['jamais_envoye'])
  })
})

describe('the facts', () => {
  it('are exactly those of the rules, each from its source, with a text for each value', () => {
    for (const { id } of surprise.sources) {
      const own = new Story(surprise, NIGHT).play(`check_${id}`).flatMap(({ fact }) => fact ?? [])
      expect(own.sort()).toEqual(FACTS.filter((fact) => surprise.facts[fact].source === id).sort())
    }
    for (const fact of FACTS) {
      expect(new Set(valuesOf(fact).map((excuse) => textOf(fact, excuse))).size, fact).toBe(3)
    }
  })

  const LANDMARK_WORDS: Record<string, RegExp> = { poste: /\bla poste\b/, cinema: /\b(le|du) cinéma\b/, fontaine: /\bla fontaine\b/ }
  const PLACE_WORDS: Record<string, RegExp> = { piscine: /piscine/i, supermarche: /supermarché/i, bibliotheque: /bibliothèque/i }
  /** What each text must hold, by its fact and its value: the words that rule out this one and no other. */
  const MUST: Record<string, Record<string, RegExp>> = {
    photo_repere: LANDMARK_WORDS,
    message_repere: LANDMARK_WORDS,
    vocal_bruit: { tele: /19:31.*lui répond/, enfants: /19:31.*que des voix graves/, chorale: /19:31.*Personne ne chante/ },
    message_retour: { bus: /carte de bus/, velo: /ton vélo dort chez lui/, pied: /entorse.*marcher non/ },
    porte: LANDMARK_WORDS,
    bruit: { tele: /télé est en réparation\. Retour lundi/, enfants: /enfants jusqu'à 18 h/, chorale: /chorale .*le mardi seulement/ },
    retour: { bus: /, bus : le dernier passe à 19:15/, velo: /, vélos : garage obligatoire.*19:45 et rouvre à 7 h/, pied: /, à pied : un seul accès.*ferme à 19:45/ },
  }

  it.each(FACTS)('of %s say what the rules say they do, and nothing of the others', (fact) => {
    const [source, place, about] = fact.split('_')
    const words = MUST[source === 'plan' ? about : fact]
    expect(Object.keys(words).sort()).toEqual([...valuesOf(fact)].sort())
    for (const value of valuesOf(fact)) {
      const text = textOf(fact, value)
      expect(Object.keys(words).filter((other) => words[other].test(text)), text).toEqual([value])
      // Only the map names a place: its own, first. Nothing else can rule one out alone.
      expect(Object.keys(PLACE_WORDS).filter((other) => PLACE_WORDS[other].test(text)), text).toEqual(source === 'plan' ? [place] : [])
      if (source === 'plan') expect(text.search(PLACE_WORDS[place])).toBe(0)
    }
  })

  it('of a watcher leave no way past: since 19:00, everybody, nobody known', () => {
    for (const fact of ['photo_repere', 'message_repere']) for (const landmark of LANDMARKS) {
      expect(textOf(fact, landmark)).toMatch(/depuis 19 h.*tout le monde.*personne (que je connais|de connu)/i)
    }
    for (const place of EXCUSES.lieu) expect(textOf(`plan_${place}_porte`, 'poste')).toMatch(/une seule porte, juste en face/)
  })

  it('of the map are the same notices for every place', () => {
    const without = (text: string) => text.replace(/^[^ ,:]+/, '')
    for (const about of ['porte', 'bruit', 'retour']) for (const value of valuesOf(`plan_piscine_${about}`)) {
      expect(new Set(EXCUSES.lieu.map((place) => without(textOf(`plan_${place}_${about}`, value)))).size).toBe(1)
    }
  })
})

describe('the answers', () => {
  it('are always offered in the same order, free, with a phrase of the player that has no gender', () => {
    const story = new Story(surprise, NIGHT)
    const options = story.options('ines')
    expect(options.map(({ key }) => key)).toEqual(Object.values(EXCUSES).flat())
    expect(new Set(options.map(({ cost }) => cost))).toEqual(new Set([0]))
    // An arrival just now, a departure at eight: the facts count on both.
    const SAID: Record<ExcuseId, RegExp> = {
      piscine: /^je viens d'arriver à la piscine$/, supermarche: /^je viens d'arriver au supermarché$/, bibliotheque: /^je viens d'arriver à la bibliothèque$/,
      tele: /^c'est une télé$/, enfants: /^c'est un groupe d'enfants$/, chorale: /^c'est une chorale$/,
      bus: /^je pars à 20 h, je rentre en bus$/, velo: /^je pars à 20 h, je rentre à vélo$/, pied: /^je pars à 20 h, je rentre à pied$/,
    }
    const LABELS: Record<ExcuseId, RegExp> = { piscine: /piscine/, supermarche: /supermarché/, bibliotheque: /bibliothèque/, tele: /télé/,
      enfants: /enfants/, chorale: /chorale/, bus: /bus/, velo: /vélo/, pied: /pied/ }
    for (const { key, text } of options) {
      expect(text).toMatch(LABELS[key])
      expect(story.choose('ines', key), key).toEqual([{ from: 'moi', text: expect.stringMatching(SAID[key]) }])
    }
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

it('the unsent message always says that Inès never had it, in three ways, by three people, about any excuse', () => {
  const WORDS: Record<ExcuseId, RegExp> = { piscine: /piscine/, supermarche: /supermarché/, bibliotheque: /bibliothèque/, tele: /télé/,
    enfants: /enfants/, chorale: /chorales/, bus: /le bus/, velo: /vélo/, pied: /marcher/ }
  const NOT_SENT = [/commencé à écrire à Inès .*fermé l'appli/, /à Inès .*parti chez ma dentiste/, /à Inès .*effacé avant l'envoi/]
  const tellers = NOT_SENT.map((how, flavour) => {
    const lines = Object.values(EXCUSES).flat().map((unsent) => {
      const [line, ...rest] = new Story(surprise, { ...withValues({ jamais: unsent }), flavour }).play('jamais_envoye')
      expect(rest).toEqual([])
      expect(line.text).toMatch(how)
      expect(Object.keys(WORDS).filter((other) => WORDS[other].test(line.text)), line.text).toEqual([unsent])
      expect(line.fact).toBeUndefined()
      return line.from
    })
    expect(new Set(lines).size).toBe(1)
    return lines[0]
  })
  expect(new Set(tellers).size).toBe(3)
})
