import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { surprise } from '../../src/episodes/surprise'
import { EXCUSES, LANDMARKS } from '../../src/episodes/surprise/nights'
import type { ExcuseId, Night } from '../../src/episodes/types'
import { Story, type Line } from '../../src/story/story'
import { ANY_NIGHT } from './players'

const NIGHT = surprise.parseNight(ANY_NIGHT)!
const FACTS = Object.keys(surprise.facts)
/** What a fact can be about: a landmark, a noise or a way back. */
const valuesOf = (fact: string) => (/_(repere|porte)$/.test(fact) ? LANDMARKS : EXCUSES[fact.split('_').at(-1)!])
const withValues = (values: Record<string, string>): Night => ({ ...NIGHT, values: { ...NIGHT.values, ...values } })
/** What a line of the map can allow, when it rules this out. */
const permittedBy = (fact: string, excuse: ExcuseId) => (/^plan_\w+_(bruit|retour)$/.test(fact) ? valuesOf(fact).filter((other) => other !== excuse) : [])
const textOf = (fact: string, excuse: ExcuseId, allowed = permittedBy(fact, excuse)[0]) =>
  new Story(surprise, withValues({ [fact]: excuse, ...(allowed ? { [fact.replace('plan', 'permis')]: allowed } : {}) })).factText(surprise.facts[fact].source, fact)

const INK = readFileSync(new URL('../../story/surprise.ink', import.meta.url), 'utf8')
const KNOTS = new Map([...INK.matchAll(/^=== (?:function )?(\w+)(?:\(\))?\n(.*?)(?=^===|(?![^]))/gms)].map(([, knot, body]) => [knot, body.replace(/^\/\/.*$/gm, '')]))
/** Which knots depend on these variables. The end only has their names between quotes. */
const reading = (names: RegExp) => [...KNOTS].filter(([, body]) => names.test(body.replace(/"\w+"/g, ''))).map(([knot]) => knot).sort()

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
    expect(reading(/\b(plan|permis)_\w+_(porte|bruit|retour)\b/)).toEqual(['check_plan'])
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
    vocal_bruit: { tele: /19:31.*lui répond/, enfants: /19:31.*que des voix graves/, chorale: /19:31.*propose de chanter\. Tout le monde dit non/ },
    message_retour: { bus: /à propos de toi : « sa carte de bus est chez moi.*sans carte, plus personne monte/, velo: /à propos de toi : « son vélo est chez moi.*plus un à louer.*personne prête le sien/, pied: /à propos de toi : « c'est une entorse.*marcher non/ },
    porte: LANDMARK_WORDS,
    bruit: { tele: /Télé : une seule, éteinte dès 19 h\./, enfants: /Enfants : tous dehors à 18 h\./, chorale: /Chorales : le mardi, jamais un autre jour\./ },
    retour: { bus: /Bus : un seul arrêt, dernier à 19:20\./, velo: /Vélos : garage obligatoire, fermé dès 19:35\./, pied: /À pied : passerelle obligatoire, fermée dès 19:35\./ },
  }
  /** The same notice when the map allows it: open at 19:31 for a noise, well after 20:00 for a departure, on a Friday. */
  const ALLOWS: Record<ExcuseId, RegExp> = {
    tele: /Télé : une seule, éteinte dès 21 h\./, enfants: /Enfants : tous dehors à 20 h\./, chorale: /Chorales : le vendredi, jamais un autre jour\./,
    bus: /Bus : un seul arrêt, dernier à 23:20\./, velo: /Vélos : garage obligatoire, fermé dès 23:35\./, pied: /À pied : passerelle obligatoire, fermée dès 23:35\./,
  }

  it.each(FACTS)('of %s say what the rules say they do, and nothing of the others', (fact) => {
    const [source, place, about] = fact.split('_')
    const words = MUST[source === 'plan' ? about : fact]
    expect(Object.keys(words).sort()).toEqual([...valuesOf(fact)].sort())
    for (const value of valuesOf(fact)) for (const allowed of [undefined, ...permittedBy(fact, value)]) {
      const text = textOf(fact, value, allowed)
      expect(Object.keys(words).filter((other) => words[other].test(text)), text).toEqual([value])
      // Only the map names a place: its own, first. Nothing else can rule one out alone.
      expect(Object.keys(PLACE_WORDS).filter((other) => PLACE_WORDS[other].test(text)), text).toEqual(source === 'plan' ? [place] : [])
      if (source === 'plan') expect(text.search(PLACE_WORDS[place])).toBe(0)
    }
  })

  it('of the map name two excuses, one ruled out and one allowed, in the order of the buttons', () => {
    for (const fact of FACTS.filter((id) => /^plan_\w+_(bruit|retour)$/.test(id))) for (const value of valuesOf(fact)) for (const allowed of permittedBy(fact, value)) {
      const text = textOf(fact, value, allowed)
      expect(Object.keys(ALLOWS).filter((other) => ALLOWS[other].test(text)), text).toEqual([allowed])
      const inOrder = valuesOf(fact).filter((excuse) => [value, allowed].includes(excuse)).map((excuse) => text.search(excuse === value ? MUST[fact.split('_')[2]][excuse] : ALLOWS[excuse]))
      expect(inOrder, text).toEqual([...inOrder].sort((a, b) => a - b))
      // The third one may well be there.
      expect(text).not.toMatch(/seulement|uniquement|rien d'autre/)
      expect(text.length, text).toBeLessThanOrEqual(110)
    }
    expect(new Story(surprise, NIGHT).play('check_plan')[0].text).toMatch(/ne signale pas tout/)
  })

  it('of a watcher leave no way past: since 19:00, everybody, nobody known', () => {
    // Seated before the player says to have come, and still there after the way out has closed.
    for (const fact of ['photo_repere', 'message_repere']) for (const landmark of LANDMARKS) {
      expect(textOf(fact, landmark)).toMatch(/19:38 : .*depuis 19 h.*tout le monde.*personne (que je connais|qu'on connaît)/i)
    }
    for (const place of EXCUSES.lieu) expect(textOf(`plan_${place}_porte`, 'poste')).toMatch(/une seule porte, juste en face/)
  })

  it('of the map are the same notices for every place', () => {
    const without = (text: string) => text.replace(/^[^ .:]+/, '')
    for (const about of ['porte', 'bruit', 'retour']) for (const value of valuesOf(`plan_piscine_${about}`)) {
      expect(new Set(EXCUSES.lieu.map((place) => without(textOf(`plan_${place}_${about}`, value)))).size).toBe(1)
    }
  })
})

describe('the answers', () => {
  it('are always offered in the same order, free, with a phrase of the player that has no gender', () => {
    const story = new Story(surprise, NIGHT)
    const options = story.options('ines').filter(({ action }) => action.kind === 'answer')
    // The rule says it before the first answer.
    expect(surprise.rule.join(' ')).toMatch(/depuis 19:15.*repars à 20:00/)
    expect(options.map(({ key }) => key)).toEqual(Object.values(EXCUSES).flat())
    expect(new Set(options.map(({ cost }) => cost))).toEqual(new Set([0]))
    // There since 19:15, leaving at eight: the facts count on both.
    const SAID: Record<ExcuseId, RegExp> = {
      piscine: /^je suis à la piscine depuis 19:15$/, supermarche: /^je suis au supermarché depuis 19:15$/, bibliotheque: /^je suis à la bibliothèque depuis 19:15$/,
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
    for (const { id } of surprise.ask!.questions) expect(KNOTS.get(`tient_${id}`)).not.toMatch(/\{(?! saveur:)/)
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
  const NOT_SENT = [/commencé à écrire à Inès .*endormi avant de l'envoyer/, /à Inès .*parti chez ma dentiste/, /à Inès .*effacé avant l'envoi/]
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

describe('the small talk', () => {
  /** Every word that could speak for or against an excuse, or name a landmark. */
  const TELLING = /piscine|supermarché|biblioth|télé(?!phone)|enfant|choral|chant|\bbus\b|vélo|\bpieds?\b|march|\bposte\b|cinéma|fontaine|\blivre|nage|courses|\bN4\b/i
  const FLAVOUR = [0, 1, 2]
  const storyOf = (flavour: number) => new Story(surprise, { ...NIGHT, flavour })
  const bought = (story: Story, thread: string) => story.options(thread).filter(({ action }) => action.kind === 'reply')

  it('can be bought twice from Inès and twice in the room, at one small price', () => {
    const story = storyOf(0)
    for (const thread of ['ines', 'salon']) expect(bought(story, thread).map(({ cost }) => cost)).toEqual([4, 4])
  })

  it('and every message that comes by itself say nothing of any excuse, and change with each set of jokes', () => {
    const told = FLAVOUR.map((flavour) => {
      const story = storyOf(flavour)
      const knots = [...surprise.arrivals.map(({ knot }) => knot).filter((knot) => knot !== 'jamais_envoye'), 'premier_faux_pas', 'dernier_faux_pas']
      const said: [string, Line[]][] = [
        ...knots.map((knot): [string, Line[]] => [knot, story.play(knot)]),
        ...['ines', 'salon'].flatMap((thread) => bought(story, thread).map(({ key }): [string, Line[]] => [key, story.choose(thread, key)])),
      ]
      return Object.fromEntries(said.map(([knot, lines]) => [knot, lines.map(({ text }) => text).join(' ')]))
    })
    for (const texts of told) for (const [knot, text] of Object.entries(texts)) expect(text, knot).not.toMatch(TELLING)
    for (const knot of Object.keys(told[0])) expect(new Set(told.map((texts) => texts[knot])).size, knot).toBe(3)
  })

  it('gives everyone in the room something to say, whatever the jokes', () => {
    const members = surprise.contacts.find(({ id }) => id === 'salon')!.members!.map(({ id }) => id)
    for (const flavour of FLAVOUR) {
      const story = storyOf(flavour)
      const writers = surprise.arrivals.filter(({ thread }) => thread === 'salon').flatMap(({ knot }) => story.play(knot).map(({ from }) => from))
      expect([...new Set(writers)].sort()).toEqual([...members].sort())
    }
  })

  it('never gives the player a gender', () => {
    const player = storyOf(0).options('ines').concat(storyOf(0).options('salon'))
    for (const { text } of player) expect(text).not.toMatch(/\b(seul|seule|prêt|prête|sûr|sûre)\b/)
  })
})

it('the end has a reason of its own for each way to be wrong, and a word of Inès for each excuse', () => {
  const story = new Story(surprise, NIGHT)
  const ways = [
    ...['photo_repere', 'message_repere'].map((fact) => ['piscine', fact]),
    ...['vocal_bruit', 'plan_piscine_bruit'].flatMap((fact) => EXCUSES.bruit.map((excuse) => [excuse, fact])),
    ...['message_retour', 'plan_piscine_retour'].flatMap((fact) => EXCUSES.retour.map((excuse) => [excuse, fact])),
  ]
  const reasons = ways.map(([excuse, fact]) => story.why(excuse, fact))
  expect(new Set(reasons).size).toBe(14)
  expect(reasons).not.toContain('')
  const opinions = Object.values(EXCUSES).flat().map((excuse) => story.play(`avis_${excuse}`))
  expect(new Set(opinions.map(([{ text }]) => text)).size).toBe(9)
  expect(opinions.every((lines) => lines.length === 1 && lines[0].from === 'ines')).toBe(true)
})
