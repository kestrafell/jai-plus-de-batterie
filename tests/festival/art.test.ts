import { describe, expect, it } from 'vitest'
import { festival } from '../../src/episodes/festival'
import { absentPanel, endPanel, fieldScene, portrait, siteMap } from '../../src/episodes/festival/art'
import { readPlan } from '../../src/episodes/festival/map'
import type { Ending, Night } from '../../src/episodes/types'
import { Story } from '../../src/story/story'
import { soundsOf } from '../../src/ui/sound'

const CONTACTS = festival.contacts.map(({ id }) => id)
const ENDINGS = Object.keys(festival.endings) as Ending[]
const NIGHTS = festival.allNights()

const wordsOf = (markup: string) => [...markup.matchAll(/<text[^>]*>([^<]*)</g)].map(([, text]) => text)

describe('the three faces', () => {
  const features = (markup: string) => /<g class="features".*?<\/g>/.exec(markup)?.[0]
  const box = (markup: string) => /viewBox="[^"]+"/.exec(markup)?.[0]

  it('have the same eyes, the same mouth and the same size', () => {
    expect(features(portrait(CONTACTS[0]))).toMatch(/<path/)
    expect(new Set(CONTACTS.map((who) => features(portrait(who)))).size).toBe(1)
    expect(new Set(CONTACTS.map((who) => box(portrait(who)))).size).toBe(1)
    expect(new Set(CONTACTS.map(portrait)).size).toBe(3)
  })
})

describe('the map', () => {
  const factsOf = (night: Night) =>
    new Story(festival, night).play('check_plan').flatMap(({ fact, text }) => (fact ? [{ id: fact, source: 'plan', text }] : []))

  it('draws what the facts say, and nothing about who is there', () => {
    const seen = new Map<string, Set<string>>()
    // What else the night holds changes nothing on the map.
    for (const night of NIGHTS.filter(({ versions: v }) => v.PZ + v.PK + v.VK === 3)) {
      const facts = factsOf(night)
      const said = facts.map(({ text }) => text).join(' ')
      const plan = readPlan(facts)
      expect(plan.stream).toBe(said.includes('les tentes et le maïs') ? 'maize' : 'orchard')
      expect(plan.reviews.map(({ when }) => when)).toEqual(said.includes('été dernier') ? ['L\'été dernier', 'Ce soir'] : ['Ce soir'])
      const tonight = said.slice(said.indexOf('Avis de ce soir'))
      expect(plan.reviews.at(-1)!.ride).toBe(tonight.includes('la vue') ? 'view' : 'bumps')
      const drawn = siteMap(plan)
      seen.set(drawn, (seen.get(drawn) ?? new Set()).add(night.right))
    }
    // Two sides for the stream, one review or two that disagree, in two orders.
    expect(seen.size).toBe(8)
    for (const people of seen.values()) expect(people.size).toBe(3)
  })

  it('has the stream along the lane and the field that the fact names', () => {
    const heights = (stream: 'orchard' | 'maize') => {
      const drawn = siteMap({ stream, reviews: [{ when: 'Ce soir', ride: 'view' }] })
      const word = (name: string) => Number(new RegExp(`<text[^>]* y="([\\d.]+)"[^>]*>${name}<`).exec(drawn)![1])
      return { water: Number(/class="along-sky"[^>]* d="M-?\d+ (\d+)C/.exec(drawn)![1]), word }
    }
    // Labels from the north to the south. The Pins lane is by the orchard, the Tilleuls lane by the maize.
    const { water: north, word } = heights('orchard')
    expect(north).toBeGreaterThan(word('Verger'))
    expect(north).toBeLessThan(word('Allée des Pins'))
    const { water: south } = heights('maize')
    expect(south).toBeGreaterThan(word('Allée des Tilleuls'))
    expect(south).toBeLessThan(word('Maïs'))
  })

  it('has nothing but a board with a name where the ride is, whichever ride it is', () => {
    const drawn = (ride: 'view' | 'bumps') => siteMap({ stream: 'maize', reviews: [{ when: 'Ce soir', ride }] })
    expect(drawn('view').replace(/<text.*?<\/text>/g, '')).toBe(drawn('bumps').replace(/<text.*?<\/text>/g, ''))
    // A post, a board, its word.
    expect(drawn('view')).toMatch(/<g transform="translate\(\d+ \d+\)"><path d="[^"]+"\/><path class="lamp" d="M-?\d+ -?\d+L[^"C]+"\/><text[^>]*>Manège<\/text><\/g>/)
    expect(wordsOf(drawn('view')).filter((word) => word === 'Manège')).toHaveLength(1)
  })

  it('gives both reviews the same room and settles nothing', () => {
    const drawn = siteMap({ stream: 'maize', reviews: [{ when: 'L\'été dernier', ride: 'view' }, { when: 'Ce soir', ride: 'bumps' }] })
    const words = wordsOf(drawn)
    expect(words).toEqual(expect.arrayContaining(['Allée des Pins', 'Allée des Tilleuls', 'Parking nord', 'Porte sud', 'Scène', 'Toi', 'On admire la vue.', 'On se rentre dedans.']))
    expect(words.join(' ')).not.toMatch(/roue|tamponneuses|évacu|Zoé|Karim|Info/)
  })
})

describe('the drawings', () => {
  it('have one panel per ending, and per person or place where the text differs', () => {
    const panels = ENDINGS.flatMap((ending) => CONTACTS.map((who) => endPanel(ending, who, who)))
    expect(new Set(panels).size).toBe(13)
    expect(new Set(CONTACTS.map(absentPanel)).size).toBe(3)
  })

  it('of the wrong place show the place, not who was there', () => {
    expect(endPanel('arnaque', 'zoe', 'karim')).toBe(endPanel('arnaque', 'info', 'karim'))
  })

  it('are made of plain lines and flat colours, hidden from screen readers', () => {
    const all = [...CONTACTS.map(portrait), fieldScene(), ...CONTACTS.map(absentPanel),
      ...ENDINGS.flatMap((ending) => CONTACTS.map((who) => endPanel(ending, who, who)))].join('')
    expect(all).not.toMatch(/undefined|NaN|gradient|filter|<image|https?:/i)
    expect(all.match(/<svg(?! class="sign")/g)).toHaveLength(all.match(/<svg[^>]* aria-hidden="true"/g)!.length)
  })
})

it('each caption of the videos has sounds of its own', () => {
  const captions = [...new Set(NIGHTS.filter(({ versions: v }) => v.TZ + v.VK + v.NF + v.PK + v.PF === 5)
    .flatMap((night) => new Story(festival, night).play('check_video').flatMap(({ caption }) => caption ?? [])))]
  expect(captions).toHaveLength(3)
  expect(new Set(captions.map((caption) => soundsOf(caption).join())).size).toBe(3)
})
