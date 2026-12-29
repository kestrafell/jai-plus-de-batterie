import { afterEach, expect, test, vi } from 'vitest'
import { count, isCounted, outcomeOf } from '../src/count'

const at = (href: string) => new URL(href)
const PAGES = 'https://kestrafell.github.io/jai-plus-de-batterie/'

afterEach(() => vi.unstubAllGlobals())

test('games are counted where Kestrafell publishes, and nowhere else', () => {
  expect(isCounted(at(PAGES), {})).toBe(true)
  expect(isCounted(at('https://kestrafell.com/'), {})).toBe(true)
  for (const href of ['http://localhost:4173/', 'https://someone.github.io/', 'https://kestrafell.com.example.org/', 'https://notkestrafell.com/', 'file:///index.html']) {
    expect(isCounted(at(href), {}), href).toBe(false)
  }
})

test('a browser that refuses to be tracked is not counted', () => {
  expect(isCounted(at(PAGES), { doNotTrack: '1' })).toBe(false)
  expect(isCounted(at(PAGES), { globalPrivacyControl: true })).toBe(false)
})

test('each ending is won, half won or lost', () => {
  expect((['rentre', 'eteint', 'hasard', 'arnaque', 'vu'] as const).map(outcomeOf)).toEqual(['reussi', 'reussi', 'moitie', 'rate', 'rate'])
})

test('it sends the game, the night and what happened, and nothing else', () => {
  const fetch = vi.fn((_url: string, _init: RequestInit) => Promise.reject(new Error('offline')))
  vi.stubGlobal('fetch', fetch)
  vi.stubGlobal('navigator', {})
  vi.stubGlobal('location', at(PAGES))
  count('debut', 2)
  const [url, init] = fetch.mock.calls[0]!
  expect(url).toBe('https://kestrafell.com/parties/plus.php')
  expect(String(init.body)).toBe('j=jai-plus-de-batterie&q=debut&m=2')
  expect(init.credentials).toBe('omit')
  vi.stubGlobal('location', at('http://localhost/'))
  count('debut', 2)
  expect(fetch).toHaveBeenCalledTimes(1)
})
