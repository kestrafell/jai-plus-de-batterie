import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { festival } from '../../src/episodes/festival'
import type { Contact, Night, PointId } from '../../src/episodes/types'
import { FLAVOURS, pointState } from '../../src/game/night'
import { answerTo } from '../../src/game/rules'
import { Story, type Line } from '../../src/story/story'
import { questionsOf } from '../players'

const { facts: FACTS, points } = festival
const NIGHTS = festival.allNights()
const POINTS = Object.keys(points)
const PERSONAL = ['PZ', 'PK', 'PF']
const SHARED = [['TZ', 'TF'], ['VK', 'VZ'], ['NF', 'NK']]
const CONTACTS = festival.contacts.map(({ id }) => id)
const SOURCES = festival.sources.map(({ id }) => id)
const VERSIONS = [1, 2] as const
const NIGHT = NIGHTS[0]

const full = ({ text, caption = '' }: Line) => `${text} ${caption}`.trim()
const where = (find: (night: Night) => boolean): Night => NIGHTS.find(find)!
const stateOf = (point: PointId, state: string, version: 1 | 2) =>
  where((night) => pointState(night, point) === state && night.versions[point] === version)
const present = (right: Contact) => where((night) => night.right === right)
const read = (night: Night, knot: string) => new Story(festival, night).play(knot).map(full).join(' ')
const factText = (night: Night, id: string) =>
  full(new Story(festival, night).play(`check_${FACTS[id].source}`).find(({ fact }) => fact === id)!)

/** The nine phrases, in the order of the points. */
function phrasesOf(story: Story): Record<PointId, string> {
  const { byPoint, to } = questionsOf(festival)
  const lines = CONTACTS.flatMap((who) => story.play(`${who}_0`))
  for (const key of Object.values(byPoint)) lines.push(...story.choose(to[key!], key!))
  return Object.fromEntries(lines.flatMap(({ phrase, text }) => (phrase ? [[phrase, text]] : [])))
}

const INK = readFileSync(new URL('../../story/festival.ink', import.meta.url), 'utf8')

/** What a knot reads of the night: nothing else can change its text. */
function variablesOf(knot: string): string[] {
  const [, body] = new RegExp(`^=== ${knot}\\n(.*?)(?=^===|(?![^]))`, 'ms').exec(INK)!
  return [...new Set(body.match(/\b[ve]_[A-Z]{2}\b|(?<=[{&|(]\s*)(?:present|parti|trouves)\b/g) ?? [])]
}

/** Reads a knot once for each set of the values it depends on: 9 600 nights take no longer than a few. */
function remembering<T>(knot: string, readKnot: (story: Story) => T): (night: Night) => T {
  const names = variablesOf(knot)
  const known = new Map<string, T>()
  return (night) => {
    const key = names.map((name) => {
      const [kind, point] = name.split('_')
      return kind === 'v' ? night.versions[point] : kind === 'e' ? pointState(night, point) : night.right
    }).join()
    if (!known.has(key)) known.set(key, readKnot(new Story(festival, night)))
    return known.get(key)!
  }
}

describe('over the 9 600 nights', () => {
  const { byPoint, to } = questionsOf(festival)
  const taggedIn = (lines: Line[]) => lines.filter(({ phrase }) => phrase).map(({ text }) => text)
  const phraseReaders = CONTACTS.flatMap((who) => [
    remembering(`${who}_0`, (story) => taggedIn(story.play(`${who}_0`))),
    remembering(`fil_${who}`, (story) => Object.values(byPoint).filter((key) => to[key!] === who)
      .flatMap((key) => taggedIn(story.choose(who, key!)))),
  ])
  const factReaders = SOURCES.map((source) => remembering(`check_${source}`, (story) => story.play(`check_${source}`).map(full)))
  const shown = NIGHTS.map((night) => ({
    night,
    phrases: phraseReaders.flatMap((readPhrases) => readPhrases(night)),
    facts: factReaders.flatMap((readFacts) => readFacts(night)),
  }))

  /** Each text must weigh as much whoever is there. */
  const expectSame = (show: (one: (typeof shown)[number]) => string[], count: number) => {
    const weights = new Map<string, number[]>()
    for (const one of shown) {
      for (const text of show(one)) {
        const byRight = weights.get(text) ?? CONTACTS.map(() => 0)
        byRight[CONTACTS.indexOf(one.night.right)] += one.night.weight
        weights.set(text, byRight)
      }
    }
    expect(weights.size).toBe(count)
    for (const [text, byRight] of weights) expect(new Set(byRight).size, `${text}: ${byRight}`).toBe(1)
  }

  it('only the ends know who is there', () => {
    const knots = [...INK.matchAll(/^=== (\w+)$/gm)].map(([, knot]) => knot)
    expect(knots.length).toBeGreaterThan(40)
    const telling = knots.filter((knot) => variablesOf(knot).some((name) => ['present', 'parti', 'trouves'].includes(name)))
    expect(telling.sort()).toEqual(['fin_arnaque', 'fin_eteint', 'fin_hasard', 'fin_rentre'])
  })

  it('no phrase says who is there', () => expectSame(({ phrases }) => phrases, 18))

  // 4 introductions, 6 facts about nothing, 3 shared facts in 2 versions, 3 personal ones in 4.
  it('no line of a source says who is there', () => expectSame(({ facts }) => facts, 4 + 6 + 6 + 12))

  it('the four sources together do not say it either', () => expectSame(({ facts }) => [facts.join('\n')], 64 * 8))

  it('no text concludes, nor has a long dash or leftover markup', () => {
    const texts = new Set(shown.flatMap(({ phrases, facts }) => [...phrases, ...facts]))
    for (const text of texts) {
      expect(text).not.toMatch(/\b(ment|mentir|menteur|menteuse|mensonge|fausse|preuve|accuse|suspect|bizarre|donc|arnaque|contredit)\b/i)
      expect(text).not.toMatch(/[—#{}|]|undefined|\s{2,}\S/)
    }
  })
})

describe('the facts', () => {
  it('are exactly those of the rules, each from its source', () => {
    for (const source of SOURCES) {
      const own = new Story(festival, NIGHT).play(`check_${source}`).flatMap(({ fact }) => fact ?? [])
      expect([...own].sort()).toEqual(Object.keys(FACTS).filter((id) => FACTS[id].source === source).sort())
    }
  })

  it.each(POINTS)('of %s contradict one version with the very words that fit the other', (point) => {
    const { lyingFact } = points[point]
    const [ok1, ok2, lie1, lie2] = (['ok', 'lie'] as const).flatMap((state) =>
      VERSIONS.map((version) => factText(stateOf(point, state, version), lyingFact)))
    expect(lie1).toBe(ok2)
    expect(lie2).toBe(ok1)
    expect(ok1).not.toBe(ok2)
    expect(Math.max(ok1.length, ok2.length) / Math.min(ok1.length, ok2.length)).toBeLessThan(1.35)
    if (PERSONAL.includes(point)) {
      for (const version of VERSIONS) expect([ok1, ok2]).not.toContain(factText(stateOf(point, 'odd', version), lyingFact))
    }
  })

  // What changes between the two versions of a phrase, in all its spellings.
  const KEYWORDS: Record<PointId, RegExp> = {
    TZ: /toujours|évacu/i, TF: /évacu|sur place/i,
    VK: /rangées|sièges|\b(deux|trois)\b/i, VZ: /banquette|devant|dehors|\bfond\b/i,
    NF: /02:40|03:10|\b[23] ?h/i, NK: /avant|après (trois|\d)|trois heures|ensuite|(dernier|premier) départ/i,
    PZ: /rappel|scène|fin\b|partie/i, PK: /forêt|bois\b|village/i, PF: /roue|autos?\b|tampon/i,
  }

  it.each(POINTS)('never repeat the word that tells the versions of %s apart', (point) => {
    for (const version of VERSIONS) expect(factText(stateOf(point, 'lie', version), points[point].lyingFact)).not.toMatch(KEYWORDS[point])
  })

  it('name both alleys on every night, so that a name proves nothing', () => {
    for (const version of VERSIONS) expect(factText(stateOf('TZ', 'ok', version), 'camping')).toMatch(/Pins.*Tilleuls.*ruisseau/)
  })

  it('let the player count the people in the car, and name no kind of car', () => {
    for (const version of VERSIONS) {
      const review = factText(stateOf('VK', 'ok', version), 'voiture')
      // The same number and the same word in both: neither gives the size away alone.
      expect(review).toMatch(/quatre.*voyage/)
      expect(review).not.toMatch(/monospace|coupé|familiale|minibus|citadine|sportive|places?\b/i)
    }
  })

  it('leave no reason for four trips but the size of the car: one destination, no luggage, nothing else aboard', () => {
    expect(factText(stateOf('VK', 'ok', 2), 'voiture')).toMatch(/même gare.*sans bagages.*voiture vide.*quatre voyages/i)
  })

  it('give the shuttle one single departure, in the same words but for its time', () => {
    const [early, late] = VERSIONS.map((version) => factText(stateOf('NF', 'ok', version), 'navettes'))
    expect(early).toMatch(/un seul départ, une heure après la fin du dernier concert/)
    expect(late.replace(' et demie', '')).toBe(early)
    // Info Festival says that a seat is waiting: nothing here may answer that.
    expect(early).not.toMatch(/attend/i)
  })

  it('say the same of the whole way, whichever way it is', () => {
    for (const version of VERSIONS) expect(factText(stateOf('PK', 'ok', version), 'trajet')).toMatch(/jusqu'à la voie rapide\. »$/)
  })

  it('leave the links on screen from the start', () => {
    for (const right of CONTACTS) {
      expect(read(present(right), 'decor')).toMatch(/18 juillet 2027.*dernier concert a fini à 01:40.*Une seule allée.*toutes ses tentes.*longe le ruisseau/)
    }
  })
})

describe('two people on the same subject', () => {
  it('speak in their own words, and never say in a fact what they say in a phrase', () => {
    for (const [one, other] of SHARED) {
      for (const night of [stateOf(one, 'ok', 1), stateOf(one, 'ok', 2)]) {
        const phrases = phrasesOf(new Story(festival, night))
        expect(phrases[one]).not.toBe(phrases[other])
      }
    }
  })

  it('both wrong, they are both unmasked by the same fact, each with a dodge of their own', () => {
    for (const [one, other] of SHARED) {
      const night = where(({ lies }) => lies.includes(one) && lies.includes(other))
      const { lyingFact } = points[one]
      expect(points[other].lyingFact).toBe(lyingFact)
      const dodges = [one, other].map((point) => {
        expect(answerTo(festival, night, point, lyingFact)).toBe('dodge')
        return read(night, `esquive_${point}`)
      })
      expect(dodges[0]).not.toBe(dodges[1])
    }
  })
})

describe('the answers', () => {
  const answer = (night: Night, point: PointId, fact = points[point].lyingFact) =>
    new Story(festival, night).confront({ id: point, text: 'PHRASE' }, { text: 'FAIT' }, answerTo(festival, night, point, fact))

  // Words of the fact that was sent, as it is on screen.
  const DODGES: Record<PointId, [RegExp, RegExp]> = {
    TZ: [/ruisseau.*verger/, /ruisseau.*maïs/], TF: [/ruisseau/, /ruisseau/],
    VZ: [/quatre voyages/, /quatre enfants/], VK: [/quatre voyages/i, /Quatre enfants.*père/],
    NF: [/billet/, /billet/], NK: [/billet/, /billet/],
    PZ: [/baguette de batterie/, /file.*toilettes/], PK: [/église.*mairie/, /sangliers/],
    PF: [/se rentrent dedans/, /admirent la vue/],
  }

  it.each(POINTS)('to the lie of %s name the fact, in the voice of its speaker', (point) => {
    for (const version of VERSIONS) {
      const [phrase, fact, ...reply] = answer(stateOf(point, 'lie', version), point)
      expect(phrase).toMatchObject({ from: 'moi', text: 'Tu me dis « PHRASE »' })
      expect(fact).toMatchObject({ from: 'moi', text: expect.stringContaining('FAIT') })
      expect(reply.map(({ from }) => from)).toEqual([points[point].speaker])
      expect(reply[0].text).toMatch(DODGES[point][version - 1])
    }
  })

  // Each pair: what the explanation says, and where the player can read it.
  const EXPLAINED: Record<PointId, [words: RegExp, onScreen: RegExp][][]> = {
    PZ: [[[/buvette/, /buvette/], [/chargement/, /Chargement/]], [[/21:20/, /Filmée à 21:20/]]],
    PK: [[[/01:45.*sangliers/, /Modifié à 01:45 : « Sangliers/]], [[/01:45.*église, mairie, maisons/, /Modifié à 01:45 : « Église, mairie, puis des maisons/]]],
    PF: [[[/été dernier.*ce soir/, /été dernier.*ce soir/]], [[/été dernier.*ce soir/, /été dernier.*ce soir/]]],
  }

  it.each(PERSONAL)('to the odd detail of %s point to what is on screen', (point) => {
    for (const version of VERSIONS) {
      const night = stateOf(point, 'odd', version)
      const [, , ...reply] = answer(night, point)
      expect(reply.map(({ from }) => from)).toEqual([points[point].speaker])
      for (const [words, onScreen] of EXPLAINED[point][version - 1]) {
        expect(reply[0].text).toMatch(words)
        expect(factText(night, points[point].oddFact!)).toMatch(onScreen)
      }
    }
  })

  it('never tell the player that a right accusation says nothing', () => {
    for (const night of NIGHTS.filter((_, i) => i % 97 === 0)) {
      for (const point of POINTS) {
        const words = answer(night, point).slice(2).map(({ text }) => text).join(' ')
        expect(/pas le contraire/.test(words)).toBe(pointState(night, point) === 'ok')
      }
    }
  })

  it('close with the same line whoever is there, and count one accusation per person', () => {
    for (const who of CONTACTS) {
      const lines = new Set(CONTACTS.map((right) => read(present(right), `stop_${who}`)))
      expect(lines.size).toBe(1)
      expect([...lines][0]).toMatch(/une accusation par personne/i)
    }
  })
})

describe('the jokes', () => {
  const VARIED = [
    ...festival.arrivals.map(({ knot }) => knot).filter((knot) => !CONTACTS.some((who) => knot === `${who}_0`)),
    'meteo_0_ouvert', 'meteo_1_ouvert', 'objets_0_ouvert', ...SOURCES.map((source) => `check_${source}`),
    ...CONTACTS.flatMap((who) => new Story(festival, NIGHT).options(who).map(({ key }) => key)),
  ]
  const questionTo = (name: string) => CONTACTS.find((who) => new Story(festival, NIGHT).options(who).some(({ key }) => key === name))
  const QUESTIONS = new Map(VARIED.map((name) => [name, questionTo(name)]))
  const linesOf = (night: Night, name: string): Line[] => {
    const to = QUESTIONS.get(name)
    const story = new Story(festival, night)
    return to ? story.choose(to, name) : story.play(name)
  }
  const varied = NIGHTS.filter((_, i) => i % 997 === 0).flatMap((night) => VARIED.flatMap((name) => {
    const versions = Array.from({ length: FLAVOURS }, (_, flavour) => linesOf({ ...night, flavour }, name))
    expect(new Set(versions.map(({ length }) => length)).size, name).toBe(1)
    return versions[0].map((_, i) => ({ name, lines: versions.map((lines) => lines[i]) }))
      .filter(({ lines }) => new Set(lines.map(full)).size > 1)
  }))

  it('have three versions wherever they are', () => {
    expect([...new Set(varied.map(({ name }) => name))].sort()).toEqual([...VARIED].sort())
    for (const { name, lines } of varied) expect(new Set(lines.map(full)).size, name).toBe(FLAVOURS)
  })

  it('never touch a phrase, a useful fact, an offer, an answer or the decor', () => {
    for (const { lines } of varied) {
      for (const { phrase, fact } of lines) {
        expect(phrase).toBeUndefined()
        if (fact) expect(FACTS[fact].about).toEqual([])
      }
    }
    const fixed = ['decor', ...CONTACTS.flatMap((who) => [`${who}_0`, `stop_${who}`, `accord_${who}`, `rapport_${who}`]),
      ...POINTS.map((point) => `esquive_${point}`), ...PERSONAL.map((point) => `explique_${point}`)]
    for (const knot of fixed) for (const flavour of [1, 2]) expect(read({ ...NIGHT, flavour }, knot), knot).toBe(read(NIGHT, knot))
  })

  it('take as long to read, to a second or so', () => {
    const length = (name: string, flavour: number) => linesOf({ ...NIGHT, flavour }, name).map(full).join(' ').length
    for (const name of VARIED) {
      const lengths = [0, 1, 2].map((flavour) => length(name, flavour))
      expect(Math.max(...lengths) - Math.min(...lengths), `${name}: ${lengths}`).toBeLessThanOrEqual(16)
    }
    const totals = [0, 1, 2].map((flavour) => VARIED.reduce((sum, name) => sum + length(name, flavour), 0))
    expect(Math.max(...totals) / Math.min(...totals), String(totals)).toBeLessThan(1.02)
  })

  it('give nothing that could be held against something else', () => {
    // Hours, days, places, people and colours, then what the useful facts and the phrases speak of.
    const telling = new RegExp([
      /\d+[:h]\d+|hier|demain|ce soir|soirée|minuit|midi|heures?|minutes?/,
      /vert|orange|rouge|bleu|jaune|noir|blanc|gris|rose/,
      /camping|allées?|pins|tilleuls|verger|maïs|ruisseau|eau|tentes?|parking|portes? sud|entrée|forêt|village|route|mairie|église|sangliers?|buvette/,
      /navettes?|départs?|arrêt|coupé|monospace|sièges?|rangées?|banquette|coffre|avis|manèges?|roue|autos?|vue/,
      /scène|rappel|musiciens?|guitares?|batterie|toilettes|voyages?|bagages?|enfants?|file devant|zoé|léo|inès/,
    ].map(({ source }) => `(?<![\\p{L}\\d])(?:${source})(?![\\p{L}\\d])`).join('|'), 'iu')
    for (const { lines } of varied) for (const line of lines) expect(full(line)).not.toMatch(telling)
  })
})

describe('the ends', () => {
  const end = (night: Night, knot: string, went: Contact | null, found: number) => {
    const story = new Story(festival, night)
    story.conclude(went, found)
    return story.play(knot).map(full).join(' ')
  }

  it('have a missed meeting for each place, the same whoever is there', () => {
    const scenes = CONTACTS.map((went) => {
      const told = new Set(CONTACTS.filter((right) => right !== went).map((right) => end(present(right), 'fin_arnaque', went, 0)))
      expect(told.size).toBe(1)
      return [...told][0]
    })
    expect(scenes).toEqual([expect.stringMatching(/tentes/), expect.stringMatching(/parking nord est vide/), expect.stringMatching(/4,90 €/)])
    // They also play when the battery died on the way.
    for (const scene of scenes) expect(scene).not.toMatch(/téléphone|écran|vibre|t'écrit|message|1 %/i)
    // Zoé's alley may have been evacuated: nothing says that her tents are where she said, nor that they are not.
    expect(scenes[0]).not.toMatch(/allée|toujours|\bvos\b|déplacé|évacué|il y en a/i)
  })

  it('welcome the player where they went', () => {
    for (const knot of ['fin_rentre', 'fin_eteint']) {
      expect(CONTACTS.map((right) => end(present(right), knot, right, 2))).toEqual([
        expect.stringMatching(/Zoé/), expect.stringMatching(/Karim/), expect.stringMatching(/dame.*navette/),
      ])
    }
  })

  it('say without a full proof how many were found, not who', () => {
    for (const right of CONTACTS) {
      expect(end(present(right), 'fin_hasard', right, 0)).toMatch(/rien pu prouver/)
      expect(end(present(right), 'fin_hasard', right, 1)).toMatch(/trouvé une phrase fausse\. Il en restait une autre/)
      for (const found of [0, 1]) expect(end(present(right), 'fin_hasard', right, found)).not.toMatch(/Zoé|Karim|Info/)
    }
  })

  it('tell who the two others were', () => {
    for (const right of CONTACTS) {
      const others = festival.look.reveal(right)
      expect(others).toHaveLength(2)
      const { name } = festival.contacts.find(({ id }) => id === right)!
      expect(others.map(({ title }) => title).join(' ')).not.toContain(name)
    }
  })
})
