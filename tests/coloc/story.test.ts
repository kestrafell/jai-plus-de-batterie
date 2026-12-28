import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { coloc } from '../../src/episodes/coloc'
import type { Contact, Night, PointId } from '../../src/episodes/types'
import { clockTime } from '../../src/game/clock'
import { FLAVOURS } from '../../src/game/night'
import { answerTo } from '../../src/game/rules'
import { Story, type Line } from '../../src/story/story'
import { questionsOf } from '../players'
import { eventOf, lengthOf, numberOf } from './hours'

const { facts: FACTS, points } = coloc
const NIGHTS = coloc.allNights()
const CONTACTS = coloc.contacts.map(({ id }) => id)
const SOURCES = coloc.sources.map(({ id }) => id)
const HOURS: Record<Contact, PointId> = { malo: 'HM', jeanne: 'HJ', idriss: 'HI' }
const OTHERS: Record<Contact, PointId> = { malo: 'OM', jeanne: 'OJ', idriss: 'OI' }
const NIGHT = coloc.parseNight('coloc-2210-2150-2220-J-avance-0')!
const ODD_NIGHT = coloc.parseNight('coloc-2210-2150-2220-J-avance-OM.OJ.OI')!
/** One night in 101: every person, rank and direction, at every hour. */
const SOME = NIGHTS.filter((_, i) => i % 101 === 0)

const full = ({ text, caption = '' }: Line) => `${text} ${caption}`.trim()
const read = (night: Night, knot: string) => new Story(coloc, night).play(knot).map(full).join(' ')
const factText = (night: Night, id: string) =>
  full(new Story(coloc, night).play(`check_${FACTS[id].source}`).find(({ fact }) => fact === id)!)
const present = (right: Contact) => NIGHTS.find((night) => night.right === right)!
const wrongAt = (who: Contact, way: 'avance' | 'retard') => NIGHTS.find((night) => night.lies[0] === HOURS[who]
  && (night.values![`heure_${who}`] > night.truth![who]) === (way === 'avance'))!

const INK = readFileSync(new URL('../../story/coloc.ink', import.meta.url), 'utf8')
const KNOTS = new Map([...INK.matchAll(/^=== (\w+)\n(.*?)(?=^===|(?![^]))/gms)]
  .map(([, knot, body]) => [knot, body.replace(/^\/\/.*$/gm, '')]))
/** The knots that read one of these variables of the night. */
const reading = (names: RegExp) => [...KNOTS].filter(([, body]) => (body.match(/\{[^}\n]*/g) ?? []).some((code) => names.test(code))).map(([knot]) => knot).sort()

describe('what the texts can know', () => {
  it('is never, before the ends, where the key is', () => {
    expect(KNOTS.size).toBeGreaterThan(40)
    expect(reading(/\b(present|parti|trouves)\b/)).toEqual(['fin_arnaque', 'fin_eteint', 'fin_rentre'])
  })

  it('is never which phone is wrong, nor the right hour: only the end screen has it', () => {
    for (const [, body] of KNOTS) expect(body).not.toMatch(/\b(e_H[MJI]|juste_\w+|v_[A-Z]{2})\b/)
  })

  it('is each hour in one single place, and each odd detail in its own fact', () => {
    expect(reading(/\bheure_/)).toEqual(['idriss_0', 'jeanne_0', 'malo_0'])
    expect(reading(/\btram_/)).toEqual(['check_tram'])
    expect(reading(/\bconcert_/)).toEqual(['check_cour'])
    expect(reading(/\bmachine_/)).toEqual(['check_laverie'])
    expect(reading(/\be_O[MJI]\b/)).toEqual(['check_cour', 'check_cuisine', 'check_laverie'])
  })

  it('and nobody is called a liar, nor accused, on any screen of the night', () => {
    const { title, intro, rule, words, sources, endings } = coloc
    const screens = [title, ...intro, ...rule, words.goal, words.over, ...words.left, words.once('Malo'), words.closed('Malo'),
      words.none, ...sources.map(({ name }) => name), ...Object.values(endings), ...KNOTS.values()].join('\n')
    expect(screens).not.toMatch(/\b(men[ts]\w*|menteu\w*|mensonge|accus\w*|suspect\w*|coupable|trahi\w*|arnaqu(e|é)\b)/i)
    expect(screens).not.toMatch(/—|–/)
  })
})

describe('the hours on screen', () => {
  it('are those of the phones, one per person, with the place and the event, understandable alone', () => {
    for (const night of SOME) {
      for (const who of CONTACTS) {
        const [phrase] = new Story(coloc, night).play(`${who}_0`).filter((line) => line.phrase === HOURS[who])
        expect(phrase.text.match(/\d\d:\d\d/g)).toEqual([night.values![`heure_${who}`]])
        expect(phrase.text).toMatch(/clé/)
        expect(phrase.text).toMatch({ malo: /voisine d'en face.*tram/, jeanne: /sacoche du vélo.*rappel/, idriss: /laverie.*machine/ }[who]!)
      }
    }
  })

  const parts: Record<Contact, [fact: string, sum: (text: string) => number]> = {
    malo: ['tram', (text) => {
      const [, start, length] = /un premier à (\d\d:\d\d), le dernier (\d h(?: \d\d)?) après/.exec(text)!
      return at(start) + lengthOf(length)
    }],
    jeanne: ['affiche', (text) => {
      const [, start, songs, each] = /début (\d\d:\d\d), (\S+) morceaux de (\S+) minutes/.exec(text)!
      return at(start) + numberOf(songs) * numberOf(each)
    }],
    idriss: ['machine', (text) => {
      const [, start, length] = /Lancée à (\d\d:\d\d).* (\d h(?: \d\d)?) en tout/.exec(text)!
      return at(start) + lengthOf(length)
    }],
  }
  const at = (hour: string) => Number(hour.slice(0, 2)) * 60 + Number(hour.slice(3))

  it.each(CONTACTS)('of %s are dated by a fact that gives a start and a length, never the hour itself', (who) => {
    const [fact, sum] = parts[who]
    expect(points[HOURS[who]].lyingFact).toBe(fact)
    for (const night of SOME) {
      const text = factText(night, fact)
      expect(sum(text)).toBe(eventOf(night, who))
      expect(text.match(/\d\d:\d\d/g)).toHaveLength(1)
      for (const hour of [clockTime(eventOf(night, who)), night.truth![who], night.values![`heure_${who}`]]) expect(text).not.toContain(hour)
    }
  })

  it('leave no other reason than the phone: on time, without a pause, once', () => {
    expect(factText(NIGHT, 'tram')).toMatch(/sens unique.*plus rien ensuite\. Tous à l'heure/)
    expect(factText(NIGHT, 'affiche')).toMatch(/enchaînés.*Commencé pile\. Un seul rappel/)
    expect(factText(NIGHT, 'machine')).toMatch(/une seule machine a tourné, celle d'Idriss.*sans pause/)
    expect(read(NIGHT, 'decor')).toMatch(/un seul trajet.*une heure d'avance.*Lisbonne.*a une heure de retard.*Tout le reste est à l'heure/)
  })
})

describe('the facts', () => {
  it('are exactly those of the rules, each from its source', () => {
    for (const source of SOURCES) {
      const own = new Story(coloc, NIGHT).play(`check_${source}`).flatMap(({ fact }) => fact ?? [])
      expect([...own].sort()).toEqual(Object.keys(FACTS).filter((id) => FACTS[id].source === source).sort())
    }
  })

  it('show another hour for each odd detail, explained on the same line', () => {
    const odd: Record<string, [odd: RegExp, reason: RegExp]> = {
      four: [/00:00/, /Clignote depuis la coupure/], horloge: [/quatre heures dix/, /Arrêtée depuis Pâques/], montre: [/avance de cinq minutes/, /C'est fait exprès/],
    }
    for (const [fact, [strange, reason]] of Object.entries(odd)) {
      expect(factText(ODD_NIGHT, fact)).toMatch(strange)
      expect(factText(ODD_NIGHT, fact)).toMatch(reason)
      expect(factText(NIGHT, fact)).not.toMatch(strange)
      const [one, other] = [factText(ODD_NIGHT, fact), factText(NIGHT, fact)].map(({ length }) => length)
      expect(Math.max(one, other) / Math.min(one, other)).toBeLessThan(1.35)
    }
  })
})

describe('the answers', () => {
  const answer = (night: Night, point: PointId, fact: string) =>
    new Story(coloc, night).confront({ id: point, text: 'PHRASE' }, { text: 'FAIT' }, answerTo(coloc, night, point, fact))

  it.each(CONTACTS)('of %s to the right one are true both ways, and say neither which, nor an hour, nor the key', (who) => {
    for (const flavour of [0, 1, 2]) {
      const [ahead, behind] = (['avance', 'retard'] as const).map((way) =>
        answer({ ...wrongAt(who, way), flavour }, HOURS[who], points[HOURS[who]].lyingFact))
      expect(ahead).toEqual(behind)
      expect(ahead[0]).toMatchObject({ from: 'moi', text: 'Tu me dis « PHRASE »' })
      const reply = ahead.slice(2)
      expect(reply.map(({ from }) => from)).toEqual([who])
      expect(reply[0].text).toMatch(/pas la bonne heure/)
      expect(reply[0].text).not.toMatch(/\d|avance|retard|\btôt\b|\btard\b|clé|lisbonne|vacances|hiver|été\b|changé/i)
    }
  })

  it.each(CONTACTS)('of %s to an odd detail point to what is on screen', (who) => {
    const [, , ...reply] = answer(ODD_NIGHT, OTHERS[who], points[OTHERS[who]].lyingFact)
    expect(reply.map(({ from }) => from)).toEqual([who])
    const [words, onScreen] = { malo: [/coupure de juillet.*post-it/, /Post-it.*coupure de juillet/],
      jeanne: [/arrêtée depuis Pâques.*sous la photo/, /noté dessous.*Arrêtée depuis Pâques/], idriss: [/gravé.*ma sœur.*exprès/, /Gravé.*exprès.*Ta sœur/] }[who]!
    expect(reply[0].text).toMatch(words)
    expect(factText(ODD_NIGHT, points[OTHERS[who]].oddFact!)).toMatch(onScreen)
  })

  it('stay friendly to anything else, and close the same way after any of them', () => {
    for (const who of CONTACTS) {
      const night = NIGHTS.find(({ lies }) => lies[0] !== HOURS[who])!
      expect(answer(night, HOURS[who], points[HOURS[who]].lyingFact)[2].text).toMatch(/colle|dans mon sens|ensemble/)
      expect(answer(night, HOURS[who], 'frigo')[2].text).toMatch(/rapport/)
      expect(read(night, `stop_${who}`)).toMatch(/envoi/)
    }
  })

  it('agree to every pair that goes together, and to no other', () => {
    const FITS: Record<PointId, string[]> = { HM: ['tram'], OM: ['four'], HJ: ['affiche'], OJ: ['affiche', 'horloge'], HI: ['machine'], OI: ['machine', 'montre'] }
    for (const point of Object.keys(points)) {
      const night = NIGHTS.find(({ lies, odds }) => lies[0] !== point && odds.length === 0)!
      expect(Object.keys(FACTS).filter((fact) => answerTo(coloc, night, point, fact) === 'agree').sort(), point).toEqual(FITS[point])
    }
  })

  it('that do not help are honest: the time comes from a computer, the key was on the door', () => {
    const { to } = questionsOf(coloc)
    for (const who of CONTACTS) {
      const story = new Story(coloc, NIGHT)
      expect(Object.values(to).filter((asked) => asked === who)).toHaveLength(3)
      expect(story.choose(who, `${who}_heure`).map(full).join(' ')).toMatch(/ordi.*(tél|téléphone).*charge/i)
      expect(story.choose(who, `${who}_trouvee`).map(full).join(' ')).toMatch(/sur la porte/i)
    }
  })
})

describe('the jokes', () => {
  const questionTo = questionsOf(coloc).to
  const VARIED = [
    ...coloc.arrivals.map(({ knot }) => knot).filter((knot) => !knot.endsWith('_0') || !CONTACTS.some((who) => knot.startsWith(who))),
    'zen_0_ouvert', 'zen_1_ouvert', 'syndic_0_ouvert', ...SOURCES.map((source) => `check_${source}`), ...Object.keys(questionTo),
  ]
  const linesOf = (night: Night, name: string): Line[] => {
    const story = new Story(coloc, night)
    return questionTo[name] ? story.choose(questionTo[name], name) : story.play(name)
  }
  const varied = [NIGHT, ODD_NIGHT].flatMap((night) => VARIED.flatMap((name) => {
    const versions = Array.from({ length: FLAVOURS }, (_, flavour) => linesOf({ ...night, flavour }, name))
    expect(new Set(versions.map(({ length }) => length)).size, name).toBe(1)
    return versions[0].map((_, i) => ({ name, lines: versions.map((lines) => lines[i]) })).filter(({ lines }) => new Set(lines.map(full)).size > 1)
  }))

  it('have three versions wherever they are, and never touch a phrase or a useful fact', () => {
    expect([...new Set(varied.map(({ name }) => name))].sort()).toEqual([...VARIED].sort())
    for (const { name, lines } of varied) {
      expect(new Set(lines.map(full)).size, name).toBe(FLAVOURS)
      for (const { phrase, fact } of lines) {
        expect(phrase).toBeUndefined()
        if (fact) expect(FACTS[fact].about).toEqual([])
      }
    }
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
    const telling = new RegExp([
      /\d+[:h]\d+|hier|demain|ce soir|soirée|minuit|midi|heures?|minutes?|avance|retard|tôt|tard/,
      /vert|orange|rouge|bleu|jaune|noir|blanc|gris|rose/,
      /voisine|sacoche|vélo|cour|rue|église|appartement|cuisine|lisbonne/,
      /trams?|concert|rappel|machine|programme|horloge|montre|four|ordi|ordinateur|téléphones?|clés?/,
      /malo|jeanne|idriss/,
    ].map(({ source }) => `(?<![\\p{L}\\d])(?:${source})(?![\\p{L}\\d])`).join('|'), 'iu')
    // Jeanne may grumble about the key: everyone looks for it.
    const allowed = /tableau de suivi de la clé|Une clé pour quatre|signé Malo|dessin de Jeanne/g
    for (const { lines } of varied) for (const line of lines) expect(full(line).replace(allowed, '')).not.toMatch(telling)
  })
})

describe('the ends', () => {
  const end = (night: Night, knot: string, went: Contact | null, found: number) => {
    const story = new Story(coloc, night)
    story.conclude(went, found)
    return story.play(knot).map(full).join(' ')
  }

  it('have a scene for each empty hiding place, the same wherever the key is, and without the phone', () => {
    const scenes = CONTACTS.map((went) => {
      const told = new Set(CONTACTS.filter((right) => right !== went).map((right) => end(present(right), 'fin_arnaque', went, 0)))
      expect(told.size).toBe(1)
      return [...told][0]
    })
    expect(scenes).toEqual([expect.stringMatching(/voisine/), expect.stringMatching(/banane/), expect.stringMatching(/chaussette/)])
    for (const scene of scenes) expect(scene).not.toMatch(/téléphone|écran|vibre|message|1 %/i)
  })

  it('find the key where it is', () => {
    for (const knot of ['fin_rentre', 'fin_eteint']) {
      expect(CONTACTS.map((right) => end(present(right), knot, right, 1)))
        .toEqual([expect.stringMatching(/voisine/), expect.stringMatching(/sachet|sacoche/), expect.stringMatching(/distributeur/)])
    }
  })

  it('say by luck that a send would have helped, only to someone who sent nothing', () => {
    for (const night of SOME) {
      const told = (fact: string | null) => {
        const story = new Story(coloc, night)
        if (fact) story.confront({ id: 'HM', text: 'PHRASE' }, { text: 'FAIT' }, answerTo(coloc, night, 'HM', fact))
        story.conclude(night.right, 0)
        return story.play('fin_hasard').map(full).join(' ')
      }
      expect(told(null)).toMatch(/Tu n'as rien envoyé\. Un envoi t'aurait dit si tu avais raison\./)
      // The one line apart, the same words, whatever was sent.
      for (const fact of ['tram', 'frigo']) expect(told(fact)).toBe(told(null).replace(/ Tu n'as rien envoyé.*?raison\./, ''))
    }
  })

  it('say by luck that a phone was wrong, without a name', () => {
    for (const right of CONTACTS) {
      const told = end(present(right), 'fin_hasard', right, 0)
      expect(told).toMatch(/Un des trois téléphones n'avait pas la bonne heure/)
      expect(told).not.toMatch(/Malo|Jeanne|Idriss/)
    }
  })

  it('tell whose phone, which way, and the real order, only to someone who found it', () => {
    for (const who of CONTACTS) {
      for (const way of ['avance', 'retard'] as const) {
        const night = wrongAt(who, way)
        expect(coloc.look.reveal(night, [])).toEqual([])
        const [told, ...rest] = coloc.look.reveal(night, night.lies)
        expect(rest).toEqual([])
        expect(told.who).toBe(who)
        expect(told.title).toContain(way === 'avance' ? 'une heure d\'avance' : 'une heure de retard')
        expect(told.title).toContain(coloc.contacts.find(({ id }) => id === who)!.name)
        const real = CONTACTS.map((id) => night.truth![id]).sort()
        const hours = told.story.match(/\d\d:\d\d/g)!
        expect(hours.slice(0, 2)).toEqual([night.values![`heure_${who}`], night.truth![who]])
        expect(hours.slice(2)).toEqual(real)
        // The last place named is the one with the key.
        expect(told.story).toMatch({ malo: /chez la voisine à [\d:]+\.$/, jeanne: /dans la sacoche à [\d:]+\.$/, idriss: /à la laverie à [\d:]+\.$/ }[night.right]!)
      }
    }
  })
})
