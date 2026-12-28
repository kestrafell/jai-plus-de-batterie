import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { EPISODES } from '../src/episodes'
import { Story } from '../src/story/story'

const root = fileURLToPath(new URL('..', import.meta.url))
const ENGINE = ['src/main.ts', ...['src/game', 'src/story', 'src/ui'].flatMap((folder) =>
  readdirSync(root + folder).filter((name) => /\.(ts|css)$/.test(name)).map((name) => `${folder}/${name}`))]

/** Where the nights take place, in the words of their texts and drawings. */
const PLACES = [
  'parking', 'car park', 'poteau', 'observatoire', 'arrêt', 'bus', 'n4', 'campus', 'port', 'lilas', 'salle des fêtes',
  'bibliothèque', 'library', 'vestiaire', 'photomaton', 'observatory',
]

it('the engine and the screens name nobody and no place: only the episodes do', () => {
  const names = EPISODES.flatMap(({ contacts, notices, sources, points }) =>
    [...[...contacts, ...notices, ...sources].flatMap(({ id, name }) => [id, name]), ...Object.keys(points)])
  // « nuit » is also the word for a night, as in « ?nuit= ».
  const banned = [...new Set([...names, ...PLACES].map((name) => name.toLowerCase()))].filter((name) => name !== 'nuit')
  expect(banned).toEqual(expect.arrayContaining(['léo', 'ines', 'photo', 'carte', 'nuit+', 'l1']))
  const found = ENGINE.flatMap((path) => {
    const words = readFileSync(root + path, 'utf8').toLowerCase()
    return banned.filter((name) => new RegExp(`(?<![\\p{L}\\d])${name.replace('+', '\\+')}(?![\\p{L}\\d])`, 'u').test(words))
      .map((name) => `${path}: ${name}`)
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
    for (const { right, lies } of episode.allNights()) {
      expect(lies.map((lie) => points[lie].speaker).sort()).toEqual(ids(contacts).filter((id) => id !== right).sort())
    }
    expect(accusations).toBeGreaterThanOrEqual(contacts.length - 1)
  })

  it('has its messages, its sources and its endings in its story', () => {
    const [night] = episode.allNights()
    const knots = [
      'decor', 'ecran_eteint', ...arrivals.map(({ knot }) => knot), ...ids(contacts).map((id) => `stop_${id}`),
      ...Object.keys(endings).map((ending) => `fin_${ending}`),
    ]
    for (const knot of knots) expect(new Story(episode, night).play(knot), knot).not.toEqual([])
    const sold = new Story(episode, night).options('actions').flatMap(({ action }) => (action.kind === 'check' ? action.id : []))
    expect(sold.sort()).toEqual(ids(sources).sort())
  })
})
