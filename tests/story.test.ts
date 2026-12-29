import { beforeAll, describe, expect, it } from 'vitest'
import { bus } from '../src/episodes/bus'
import type { Contact, Night, PointId, Source } from '../src/episodes/types'
import { FLAVOURS, pointState } from '../src/game/night'
import * as rules from '../src/game/rules'
import { Story, type Line } from '../src/story/story'

const { facts: FACTS } = bus
const NIGHTS = bus.allNights()
const POINTS = Object.keys(bus.points)
const answerTo = (night: Night, point: PointId, fact: string) => rules.answerTo(bus, night, point, fact)
const speakerOf = (point: PointId) => bus.points[point].speaker
const lyingFact = (night: Night) => bus.points[night.lies[0]].lyingFact
const SOURCES: Source[] = ['hist', 'photo', 'vocal', 'carte']
const COSTS: Record<Source, number> = { hist: 18, photo: 12, vocal: 12, carte: 20 }
const CONTACTS: Contact[] = ['leo', 'ines']
const THREADS = ['leo', 'ines', 'actions'] as const
const VERSIONS = [1, 2] as const

const versionsOf = (version: 1 | 2) => Object.fromEntries(POINTS.map((point) => [point, version])) as Night['versions']
/** One night for each liar and version. */
const nightWhere = (find: (night: Night) => boolean) => NIGHTS.find(find)!
const lying = (point: PointId, version: 1 | 2) =>
  nightWhere((night) => night.lies[0] === point && night.versions[point] === version)
const stateOf = (point: PointId, state: string, version: 1 | 2) =>
  nightWhere((night) => pointState(night, point) === state && night.versions[point] === version)
const NIGHT = NIGHTS[0]

/** Everything the player can read before the end, outside the four sources and the answers. */
const FREE = [
  'decor', 'leo_0', 'leo_1', 'leo_2', 'leo_3', 'ines_0', 'ines_1', 'ines_2', 'ines_3',
  'nuit_0', 'nuit_1', 'pub_0', 'dernier_appel', 'stop_leo', 'stop_ines',
]
const ANSWERS = [
  ...POINTS.flatMap((point) => [`esquive_${point}`, `explique_${point}`]),
  ...CONTACTS.flatMap((who) => [`accord_${who}`, `rapport_${who}`]),
]
const ENDINGS = ['fin_rentre', 'fin_eteint', 'fin_hasard', 'fin_arnaque', 'fin_vu', 'ecran_eteint']

const texts = (lines: Line[]) => lines.map((line) => line.text)
const read = (night: Night, knot: string) => texts(new Story(bus, night).play(knot)).join(' ')
const full = ({ text, caption = '' }: Line) => `${text} ${caption}`
const chooseAll = (story: Story) => THREADS.flatMap((thread) =>
  story.options(thread).filter(({ action }) => action.kind !== 'check').flatMap(({ key }) => story.choose(thread, key)))
const factsOf = (story: Story) => SOURCES.flatMap((source) => story.play(`check_${source}`))

describe.each([0, 1, 2])('over the 2 304 nights, with jokes %i', (flavour) => {
  /** What each night shows, read once. */
  let nights: { night: Night; free: Line[]; sources: Line[] }[]
  beforeAll(() => {
    nights = NIGHTS.map((drawn) => {
      const night = { ...drawn, flavour }
      const story = new Story(bus, night)
      const free = [...FREE, ...ANSWERS, 'fin_hasard', 'fin_vu', 'ecran_eteint'].flatMap((knot) => story.play(knot))
      return { night, free: [...free, ...chooseAll(story)], sources: factsOf(story) }
    })
  }, 60_000)

  /** How many nights where each one is real show each text. */
  const countBy = (show: (shown: (typeof nights)[number]) => string[]) => {
    const counts = new Map<string, { leo: number; ines: number }>()
    for (const shown of nights) {
      for (const text of new Set(show(shown))) {
        const count = counts.get(text) ?? { leo: 0, ines: 0 }
        count[shown.night.right as 'leo' | 'ines']++
        counts.set(text, count)
      }
    }
    return [...counts]
  }

  it('each phrase comes from the liar in half of its nights', () => {
    const phrases = countBy(({ free }) => free.filter((line) => line.phrase).map(full))
    // One phrase has the same words in its two versions: only the colour of tonight changes.
    expect(phrases).toHaveLength(11)
    for (const [text, { leo, ines }] of phrases) expect(leo, text).toBe(ines)
  })

  it('each line of a source comes as often with either liar', () => {
    for (const [text, { leo, ines }] of countBy(({ sources }) => sources.map(full))) expect(leo, text).toBe(ines)
  })

  it('even the four sources together say nothing without a phrase', () => {
    const all = countBy(({ sources }) => [sources.map(full).join('\n')])
    expect(all.length).toBeGreaterThan(64)
    for (const [text, { leo, ines }] of all) expect(leo, text).toBe(ines)
  })

  it('the free texts and the answers depend on the versions only', () => {
    const byVersions = new Map<string, string>()
    for (const { night, free } of nights) {
      const key = POINTS.map((point) => night.versions[point]).join('')
      const words = free.map(full).join('\n')
      expect(byVersions.get(key) ?? words).toBe(words)
      byVersions.set(key, words)
    }
    expect(byVersions.size).toBe(64)
  })

  it('no fact states a conclusion', () => {
    const conclusion = /\b(ment|mentir|menteur|menteuse|mensonge|fausse|preuve|accuse|suspect|bizarre|donc|voleur|arnaque|robot|contredit)\b/i
    for (const [text] of countBy(({ sources }) => sources.map(full))) expect(text).not.toMatch(conclusion)
  })

  it('has no em dash and no leftover markup', () => {
    for (const { free, sources } of nights) {
      for (const line of [...free, ...sources]) expect(full(line)).not.toMatch(/[—#{}|]|undefined|\s{2,}\S/)
    }
  })
})

describe('facts', () => {
  it('are exactly those of the rules, each from its source', () => {
    for (const source of SOURCES) {
      const own = new Story(bus, NIGHT).play(`check_${source}`).flatMap(({ fact }) => fact ?? [])
      expect([...own].sort()).toEqual(Object.keys(FACTS).filter((id) => FACTS[id].source === source).sort())
    }
  })

  const factText = (night: Night, id: string) => {
    const lines = new Story(bus, night).play(`check_${FACTS[id].source}`)
    return full(lines.find((line) => line.fact === id)!)
  }

  describe.each(POINTS)('of %s', (point) => {
    const ids = Object.keys(FACTS).filter((id) => FACTS[id].about.includes(point) && !['quiz', 'rues'].includes(id) && !(point === 'L3' && id === 'position'))
    const words = (state: string, version: 1 | 2) => ids.map((id) => factText(stateOf(point, state, version), id)).join('\n')

    it('contradict one version with the very words that fit the other', () => {
      expect(words('lie', 1)).toBe(words('ok', 2))
      expect(words('lie', 2)).toBe(words('ok', 1))
      expect(new Set([1, 2].flatMap((v) => ['ok', 'odd', 'lie'].map((state) => words(state, v as 1 | 2)))).size).toBe(4)
    })

    it('take about as long to read whatever their state', () => {
      const lengths = VERSIONS.flatMap((v) => ['ok', 'odd'].map((state) => words(state, v).length))
      expect(Math.max(...lengths) / Math.min(...lengths)).toBeLessThan(1.35)
    })
  })

  // What changes between the two versions of a phrase, in all its spellings.
  const KEYWORDS: Record<PointId, RegExp> = {
    L1: /-\s?[12]|premier|deuxième|second/i, L2: /sœur|frère/i, L3: /23:10|23:35|parking|salle/i,
    I1: /ce soir|\bhier\b/i, I2: /vestiaire|photomaton|photo/i, I3: /parking|bibliothèque/i,
  }

  it.each(POINTS)('about %s, never repeat the word that tells its versions apart', (point) => {
    for (const version of VERSIONS) {
      const night = lying(point, version)
      const text = factText(night, lyingFact(night))
      expect(text).not.toMatch(KEYWORDS[point])
    }
  })

  it('give the link on screen, the same on every night', () => {
    for (const night of [NIGHT, NIGHTS[NIGHTS.length - 1]]) {
      expect(factText(night, 'quiz')).toMatch(/trois enfants.*ma sœur Camille.*mon frère Hugo/)
      expect(factText(night, 'rues')).toMatch(/Rue du Port : le parking\. Rue des Lilas.* : la bibliothèque/)
    }
  })

  it('give the time of the vocal with its sound, and nowhere else', () => {
    for (const state of ['ok', 'odd', 'lie']) {
      for (const version of VERSIONS) {
        const vocal = new Story(bus, stateOf('L3', state, version)).play('check_vocal')
        expect(vocal.filter(({ fact }) => fact).map(({ fact }) => fact)).toEqual(['son', 'avis'])
        for (const { fact, text } of vocal) {
          if (fact === 'son') expect(text).toMatch(/^À 23:25, /)
          else expect(text).not.toMatch(/\d/)
        }
      }
    }
  })

  it('caption every sound with what makes the difference', () => {
    const captions = (state: string, version: 1 | 2) =>
      new Story(bus, stateOf('L3', state, version)).play('check_vocal').find(({ fact }) => fact === 'son')!.caption
    expect(captions('ok', 1)).toMatch(/machine/)
    expect(captions('lie', 1)).toMatch(/foule/)
    expect(captions('odd', 1)).toMatch(/radio/)
    expect(captions('odd', 2)).toMatch(/sèche-mains/)
  })
})

describe('the jokes', () => {
  /** What changes with the jokes: messages of no use, facts about nothing, what follows a phrase or a question. */
  const VARIED = [
    'leo_1', 'leo_2', 'leo_3', 'ines_1', 'ines_2', 'ines_3',
    'nuit_0', 'nuit_0_ouvert', 'nuit_1', 'nuit_1_ouvert', 'pub_0', 'pub_0_ouvert', 'dernier_appel',
    'leo_ou', 'leo_quand', 'leo_attends', 'ines_ou', 'ines_arret', 'ines_numero',
    'check_hist', 'check_photo', 'check_vocal', 'check_carte',
  ]
  const FIXED = [
    'decor', 'leo_0', 'ines_0', 'stop_leo', 'stop_ines', 'partir_leo', 'partir_ines', ...ANSWERS, ...ENDINGS,
  ]
  const QUESTIONS = ['leo', 'ines'].flatMap((to) => new Story(bus, NIGHT).options(to).map(({ key }) => key))

  /** By knot, or by key for a choice. */
  const linesOf = (night: Night, name: string): Line[] => {
    const story = new Story(bus, night)
    if (QUESTIONS.includes(name)) return story.choose(name.split('_')[0], name)
    return name.startsWith('partir') ? story.choose('actions', name) : story.play(name)
  }
  /** The three versions of each line that has some, on nights of all kinds. */
  const varied = NIGHTS.filter((_, i) => i % 97 === 0).flatMap((night) => VARIED.flatMap((name) => {
    const versions = Array.from({ length: FLAVOURS }, (_, flavour) => linesOf({ ...night, flavour }, name))
    expect(new Set(versions.map(({ length }) => length)).size, name).toBe(1)
    return versions[0].map((_, i) => ({ name, lines: versions.map((lines) => lines[i]) }))
      .filter(({ lines }) => new Set(lines.map(full)).size > 1)
  }))

  it('have three versions wherever they are, and nothing else changes', () => {
    expect([...new Set(varied.map(({ name }) => name))].sort()).toEqual([...VARIED].sort())
    for (const { name, lines } of varied) expect(new Set(lines.map(full)).size, name).toBe(FLAVOURS)
    for (const night of [lying('L1', 1), lying('L2', 2), lying('I1', 1), lying('I3', 2)]) {
      for (const name of FIXED) {
        for (const flavour of [1, 2]) expect(linesOf({ ...night, flavour }, name), name).toEqual(linesOf(night, name))
      }
    }
  })

  it('never touch a phrase, nor a fact that is about one', () => {
    for (const { name, lines } of varied) {
      for (const { text, ...tags } of lines) {
        expect(tags, text).toEqual({ from: lines[0].from, ...(lines[0].fact ? { fact: lines[0].fact } : {}) })
        if (name.startsWith('check')) expect(FACTS[tags.fact!].about, text).toEqual([])
      }
    }
    const useless = Object.keys(FACTS).filter((id) => FACTS[id].about.length === 0)
    expect(new Set(varied.flatMap(({ lines }) => lines[0].fact ?? []))).toEqual(new Set(useless))
  })

  it('take as long to read, to a second or so', () => {
    for (const name of VARIED) {
      const lengths = [0, 1, 2].map((flavour) => linesOf({ ...NIGHT, flavour }, name).map(full).join(' ').length)
      expect(Math.max(...lengths) - Math.min(...lengths), `${name}: ${lengths}`).toBeLessThanOrEqual(16)
    }
    const totals = [0, 1, 2].map((flavour) => VARIED.flatMap((name) => linesOf({ ...NIGHT, flavour }, name)).map(full).join(' ').length)
    expect(Math.max(...totals) / Math.min(...totals), String(totals)).toBeLessThan(1.02)
  })

  // Hours, days, colours, places, people, and the things that the useful facts and the phrases speak of.
  const TELLING = new RegExp([
    /\d+[:h]\d+|lundi|mardi|jeudi|samedi|hier|demain|ce soir|soirée|minuit|heures?|minutes?|jours?|mois|semaine/,
    /septembre|octobre|juillet|décembre|janvier|noël|fête d/,
    /vert|orange|rouge|bleu|jaune|noir|blanc|gris|rose/,
    /parking|niveau|étage|sous-sol|béton|travaux|rues?|port|lilas|campus|bibliothèque|livres?|arrêt|observatoire|salle|toilettes|bar|vestiaire|photomaton|cabine|rideau|montréal|canada|neige|barrière|ticket|panneau/,
    /sœur|frère|enfants?|camille|hugo|léo|inès|dj|voleur|robot|quelqu'un|chauffeur/,
    /voiture|moteur|portière|musique|radio|enceintes|chanter?|sèche-mains|pas qui|bracelet|paillettes|photo|fichier|banderole|ciré|manteau|babyfoot|vélo|position|point/,
  ].map(({ source }) => source).map((words) => `(?<![\\p{L}\\d])(?:${words})(?![\\p{L}\\d])`).join('|'), 'giu')

  it('bring nothing new that could be held against something else', () => {
    const tellingIn = (line: Line): string[] => (full(line).toLowerCase().match(TELLING) ?? [])
    expect(tellingIn({ from: 'recit', text: 'Le bracelet vert de 23:25, au vestiaire' })).toHaveLength(4)
    for (const { lines: [first, ...others] } of varied) {
      const known = tellingIn(first)
      for (const line of others) expect(tellingIn(line).filter((word) => !known.includes(word)), line.text).toEqual([])
    }
  })
})

describe('answers', () => {
  const answer = (night: Night, point: PointId, id: string) =>
    new Story(bus, night).confront({ id: point, text: 'PHRASE' }, { text: 'FAIT' }, answerTo(night, point, id))

  it('start with what the player sends, word for word', () => {
    const [phrase, fact, reply] = answer(lying('L1', 1), 'L1', 'niveau')
    expect(phrase).toMatchObject({ from: 'moi', text: 'Tu me dis « PHRASE »' })
    expect(fact).toMatchObject({ from: 'moi', text: expect.stringContaining('FAIT') })
    expect(reply.from).toBe('leo')
  })

  // The words shared with the screen: a dodge names the fact, an explanation points to it.
  const ON_SCREEN: Record<PointId, { dodge: [RegExp, RegExp]; explain: [RegExp, RegExp] }> = {
    L1: { dodge: [/travaux/, /travaux/], explain: [/23:02.*béton/, /23:02.*béton/] },
    L2: { dodge: [/Camille, Montréal/, /Hugo, Montréal/], explain: [/Octobre.*Mardi.*Camille/, /Octobre.*Mardi.*Hugo/] },
    L3: { dodge: [/chante/, /machine.*ticket/], explain: [/portière.*Radio Campus/, /sèche-mains/] },
    I1: { dodge: [/orange, vert.*bracelet/, /vert, orange.*bracelet/], explain: [/juillet 2019.*banderole.*2026/, /juillet 2019.*banderole.*2026/] },
    I2: { dodge: [/ciré/, /cabine/], explain: [/21:10.*22:40.*sous-sol/, /21:10.*22:40.*sous-sol/] },
    I3: { dodge: [/rue des Lilas, rue du Port/, /rue du Port, rue des Lilas/], explain: [/rue du Port.*31 décembre.*19/, /rue des Lilas.*31 décembre.*19/] },
  }

  it.each(POINTS)('about %s, dodge the lie and explain the odd detail with what is on screen', (point) => {
    for (const version of VERSIONS) {
      const lie = lying(point, version)
      const odd = stateOf(point, 'odd', version)
      const oddFact = Object.keys(FACTS).find((id) => answerTo(odd, point, id) === 'explain')!
      const dodge = answer(lie, point, lyingFact(lie)).slice(2)
      const explained = answer(odd, point, oddFact).slice(2)
      expect(texts(dodge).join(' ')).toMatch(ON_SCREEN[point].dodge[version - 1])
      expect(texts(explained).join(' ')).toMatch(ON_SCREEN[point].explain[version - 1])
      for (const { from } of [...dodge, ...explained]) expect(from).toBe(speakerOf(point))
    }
  })

  it('only say that a fact does not contradict the phrase, which is true of every pair on the same subject', () => {
    const said = new Set<string>()
    for (const night of NIGHTS.filter((_, i) => i % 11 === 0)) {
      for (const point of POINTS) {
        for (const id of Object.keys(FACTS)) {
          if (answerTo(night, point, id) === 'agree') said.add(texts(answer(night, point, id).slice(2)).join(' '))
        }
      }
    }
    expect([...said].sort()).toEqual([
      'ça dit pas le contraire. et tu m\'accuses quand même',
      'Ça dit pas le contraire. Et tu me traites de menteur ?',
    ].sort())
  })

  it('end with the same closing line, whoever lies', () => {
    for (const who of CONTACTS) {
      const lines = [NIGHT, NIGHTS[NIGHTS.length - 1]].map((night) => texts(new Story(bus, night).play(`stop_${who}`)).join(' '))
      expect(new Set(lines).size).toBe(1)
      expect(lines[0]).toMatch(/une accusation par soirée/i)
    }
  })
})

describe('options', () => {
  it('have a price and a key of their own', () => {
    const options = THREADS.flatMap((thread) => new Story(bus, NIGHT).options(thread))
    for (const { cost, action } of options) {
      expect(cost).toBe(action.kind === 'check' ? COSTS[action.id] : { reply: 4, open: 2, leave: 15, answer: 0 }[action.kind])
    }
    expect(new Set(options.map(({ key }) => key)).size).toBe(options.length)
  })

  it('are the four sources, the notices, the departures and three questions each', () => {
    const story = new Story(bus, NIGHT)
    expect(story.options('actions').map(({ action }) => action)).toEqual([
      ...SOURCES.map((id) => ({ kind: 'check', id })),
      ...['nuit_0', 'nuit_1', 'pub_0'].map((id) => ({ kind: 'open', id })),
      ...CONTACTS.map((to) => ({ kind: 'leave', to })),
    ])
    for (const to of CONTACTS) {
      expect(story.options(to).map(({ action }) => action)).toEqual(Array(3).fill({ kind: 'reply', to }))
    }
  })

  it('bring the phrases, from their speaker', () => {
    const story = new Story(bus, NIGHT)
    const phraseOf = (key: string) => {
      const thread = key.startsWith('leo') ? 'leo' : 'ines'
      return story.choose(thread, key).flatMap(({ phrase, from }) => phrase ? [[phrase, from]] : [])
    }
    expect(phraseOf('leo_ou')).toEqual([['L1', 'leo']])
    expect(phraseOf('leo_quand')).toEqual([['L3', 'leo']])
    expect(phraseOf('leo_attends')).toEqual([])
    expect(phraseOf('ines_ou')).toEqual([['I2', 'ines']])
    expect(phraseOf('ines_arret')).toEqual([['I3', 'ines']])
    expect(phraseOf('ines_numero')).toEqual([])
    for (const [knot, point] of [['leo_1', 'L2'], ['ines_1', 'I1']]) {
      expect(story.play(knot).flatMap(({ phrase }) => phrase ?? [])).toEqual([point])
    }
  })

  it('are used once and leave the other threads alone, messages arriving or not', () => {
    const story = new Story(bus, NIGHT)
    const actions = story.options('actions')
    for (let left = story.options('leo'); left.length > 0; left = left.slice(1)) {
      story.play('leo_1')
      expect(story.options('leo')).toEqual(left)
      story.choose('leo', left[0].key)
      expect(() => story.choose('leo', left[0].key)).toThrow(left[0].key)
    }
    expect(story.options('leo')).toEqual([])
    expect(story.options('actions')).toEqual(actions)
  })

  it('open a player line, then only the contact answers', () => {
    for (const to of CONTACTS) {
      for (const { key, text } of new Story(bus, NIGHT).options(to)) {
        const [first, ...rest] = new Story(bus, NIGHT).choose(to, key)
        expect(first).toEqual({ from: 'moi', text })
        expect(rest.length).toBeGreaterThan(0)
        for (const { from } of rest) expect(from).toBe(to)
      }
    }
  })
})

describe('reading', () => {
  it('keeps the fixed lines', () => {
    expect(read(NIGHT, 'leo_0')).toBe('Je suis en bas du parking, bouge pas.')
    expect(read(NIGHT, 'ines_0')).toBe("c'est inès, de la soirée viens à l'arrêt observatoire, le N4 passe encore")
  })

  it('gives tonight\'s bracelet in the decor', () => {
    const decor = (version: 1 | 2) => read({ ...NIGHT, versions: versionsOf(version) }, 'decor')
    expect(decor(1)).toMatch(/19 décembre.*23:30.*vert ce soir, orange hier\./)
    expect(decor(2)).toMatch(/19 décembre.*23:30.*orange ce soir, vert hier\./)
  })

  it('credits Nuit+ at the end only once one of its notices has come', () => {
    const story = new Story(bus, lying('L1', 1))
    expect(texts(story.play('fin_rentre')).join(' ')).not.toMatch(/Nuit\+/)
    story.play('nuit_0')
    expect(texts(story.play('fin_rentre')).join(' ')).toMatch(/Le N4 arrive\. Nuit\+ avait raison/)
  })

  it('keeps the driver announced until the end', () => {
    const driver = { 1: /sœur/i, 2: /frère/i }
    for (const version of VERSIONS) {
      const versions = versionsOf(version)
      for (const [night, knots] of [[lying('I1', 1), ['fin_rentre', 'fin_eteint']], [lying('L1', 1), ['fin_arnaque']]] as const) {
        for (const knot of knots) {
          expect(read({ ...night, versions }, knot)).toMatch(driver[version])
          expect(read({ ...night, versions }, knot)).not.toMatch(driver[version === 1 ? 2 : 1])
        }
      }
    }
  })

  it('fits the scam to the liar', () => {
    expect(read(lying('I1', 1), 'fin_arnaque')).toMatch(/arrêt.*4,90 €/)
    expect(read(lying('L1', 1), 'fin_arnaque')).toMatch(/parking.*4,90 €/)
  })

  it('finishes from memory with nothing the player may not have read', () => {
    for (const night of [lying('I1', 1), lying('L1', 1)]) expect(read(night, 'fin_eteint')).not.toMatch(/poteau|banc/)
  })

  it('ends without a proof in the same words for both, and names nobody', () => {
    expect(read(lying('I1', 1), 'fin_hasard')).toBe(read(lying('L1', 1), 'fin_hasard'))
    expect(read(NIGHT, 'fin_hasard')).toMatch(/Tu n'as rien pu prouver\./)
    expect(read(NIGHT, 'fin_hasard')).not.toMatch(/Léo|Inès/)
  })

  it('has text in every ending', () => {
    for (const night of [lying('I1', 1), lying('L1', 1)]) {
      for (const knot of ENDINGS) expect(read(night, knot), knot).not.toBe('')
    }
  })
})
