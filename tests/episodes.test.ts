import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { EPISODES } from '../src/episodes'
import type { Night } from '../src/episodes/types'
import { Story } from '../src/story/story'

const root = fileURLToPath(new URL('..', import.meta.url))
const ENGINE = ['src/main.ts', ...['src/game', 'src/story', 'src/ui'].flatMap((folder) =>
  readdirSync(root + folder).filter((name) => /\.(ts|css)$/.test(name)).map((name) => `${folder}/${name}`))]

/** Where the nights take place, in the words of their texts and drawings. */
const PLACES = [
  'parking', 'car park', 'poteau', 'observatoire', 'arrêt', 'bus', 'n4', 'campus', 'port', 'lilas', 'salle des fêtes',
  'bibliothèque', 'library', 'vestiaire', 'photomaton', 'observatory',
  'festival', 'camping', 'tentes', 'tents', 'navette', 'shuttle', 'ruisseau', 'stream', 'pins', 'tilleuls', 'verger', 'maïs',
  'grande roue', 'tamponneuses', 'porte sud', 'manège', 'buvette', 'forêt',
  'piscine', 'supermarché', 'swimming pool', 'supermarket', 'chorale', 'cinéma', 'fontaine', 'télé', 'à pied', 'gâteau', 'anniversaire', 'passerelle', 'garage', 'enfants',
  'coloc', 'voisine', 'sacoche', 'vélo', 'concert', 'distributeur', 'lisbonne',
]

/** Ids that are also ordinary words of code. They only count where the code compares with them or looks them up. */
const ORDINARY = ['nuit', 'plan', 'app']

/** Whether a source text, in lower case, speaks of this name. */
function speaksOf(words: string, name: string): boolean {
  const literal = name.replace(/[+?.()]/g, '\\$&')
  return new RegExp(ORDINARY.includes(name)
    ? `(?:[=!]==?\\s*|\\bcase\\s+|\\[)['"\`]${literal}['"\`]|['"\`]${literal}['"\`]\\s*[=!]==?`
    : `(?<![\\p{L}\\d])${literal}(?![\\p{L}\\d])`, 'u').test(words)
}

it('an ordinary word is only a name where the code tells it from others', () => {
  for (const code of ["id === 'plan'", "'plan' !== id", "case 'plan':", "drawings['plan']"]) expect(speaksOf(code, 'plan'), code).toBe(true)
  for (const code of ["class: 'plan'", '.plan { }', "get('nuit')", 'the plan of the player']) expect(speaksOf(code, 'plan'), code).toBe(false)
  expect(speaksOf("get('nuit')", 'nuit')).toBe(false)
  expect(speaksOf('// back from léo', 'léo')).toBe(true)
})

it('the engine and the screens name nobody and no place: only the episodes do', () => {
  const names = EPISODES.flatMap(({ contacts, notices, sources, points }) =>
    [...[...contacts, ...contacts.flatMap(({ members = [] }) => members), ...notices, ...sources].flatMap(({ id, name }) => [id, name]), ...Object.keys(points)])
  const banned = [...new Set([...names, ...PLACES].map((name) => name.toLowerCase()))]
  expect(banned).toEqual(expect.arrayContaining(['léo', 'ines', 'photo', 'carte', 'nuit+', 'l1']))
  const found = ENGINE.flatMap((path) => {
    const words = readFileSync(root + path, 'utf8').toLowerCase()
    return banned.filter((name) => speaksOf(words, name)).map((name) => `${path}: ${name}`)
  })
  expect(ENGINE.length).toBeGreaterThan(15)
  expect(found).toEqual([])
})

it('the nights have an id of their own', () => {
  expect(new Set(EPISODES.map(({ id }) => id)).size).toBe(EPISODES.length)
})

describe.each(EPISODES.map((episode) => [episode.title, episode] as const))('the description of « %s »', (_title, episode) => {
  const { contacts, notices, sources, points, facts, arrivals, endings, accusations } = episode
  const ids = (list: { id: string }[]) => list.map(({ id }) => id)

  it('chooses ids that the phone does not use, and gives each conversation its own', () => {
    const threads = ids([...contacts, ...notices])
    expect(new Set(threads).size).toBe(threads.length)
    for (const id of [...threads, ...ids(sources)]) {
      expect(['lock', 'map', 'actions', 'moi', 'recit']).not.toContain(id)
    }
  })

  it('only names what it describes', () => {
    for (const { thread, brings } of sources) {
      if (thread) expect(ids(contacts)).toContain(thread)
      if (brings) expect(arrivals.map(({ knot }) => knot)).toContain(brings)
    }
    for (const { speaker, lyingFact, oddFact = lyingFact } of Object.values(points)) {
      expect(ids(contacts)).toContain(speaker)
      expect(Object.keys(facts)).toEqual(expect.arrayContaining([lyingFact, oddFact]))
    }
    for (const { source, about } of Object.values(facts)) {
      expect(ids(sources)).toContain(source)
      for (const point of about) expect(Object.keys(points)).toContain(point)
    }
    for (const { thread } of arrivals) expect([...ids(contacts), ...ids(notices)]).toContain(thread)
    // The rest of the phone counts on a single map.
    expect(sources.filter(({ thread }) => !thread)).toHaveLength(1)
  })

  it('has one lie for each person who is not there, and enough accusations to find them all', () => {
    const nights = episode.allNights()
    const speakers = (night: Night) => night.lies.map((lie) => points[lie].speaker).sort()
    // Where the player answers, the others tell the truth and nobody can be accused.
    if (episode.ask) {
      expect(nights.every(({ lies, right }) => lies.length === 0 && right === episode.ask!.by)).toBe(true)
      expect(accusations).toBe(0)
      return
    }
    // Where the hours decide, nobody is absent: one phrase is wrong, whoever has the key.
    if (episode.notebook) {
      expect(new Set(nights.map(({ lies }) => lies.length))).toEqual(new Set([1]))
      expect(accusations).toBe(1)
      return
    }
    for (const night of nights) expect(speakers(night)).toEqual(ids(contacts).filter((id) => id !== night.right).sort())
    expect(accusations).toBeGreaterThanOrEqual(contacts.length - 1)
  })

  it('has its messages, its sources and its endings in its story', () => {
    const [night] = episode.allNights()
    const knots = [
      'decor', 'ecran_eteint', ...arrivals.map(({ knot }) => knot), ...(accusations > 0 ? ids(contacts).map((id) => `stop_${id}`) : []),
      ...(episode.ask ? [...episode.ask.questions.map(({ id }) => `tient_${id}`), ...episode.ask.questions.flatMap(({ excuses }) => excuses.map((id) => `avis_${id}`)), 'pourquoi', 'refuser', 'premier_faux_pas', 'dernier_faux_pas'] : []),
      ...Object.keys(endings).map((ending) => `fin_${ending}`),
    ]
    for (const knot of knots) expect(new Story(episode, night).play(knot), knot).not.toEqual([])
    const sold = new Story(episode, night).options('actions').flatMap(({ action }) => (action.kind === 'check' ? action.id : []))
    expect(sold.sort()).toEqual(ids(sources).sort())
  })
})

it('every ending says whether the night is won', () => {
  const verdicts = { rentre: 'Réussi : ', eteint: 'Réussi : ', hasard: 'À moitié réussi : ', arnaque: 'Raté : ', vu: 'Raté : ' }
  for (const { id, results } of EPISODES) {
    for (const [ending, verdict] of Object.entries(verdicts)) {
      expect(results[ending as keyof typeof verdicts].startsWith(verdict), `${id} ${ending}`).toBe(true)
    }
  }
})
