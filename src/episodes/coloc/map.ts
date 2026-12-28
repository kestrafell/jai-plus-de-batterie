import type { Fact } from '../../game/rules'

export type Sticker = 'ghost' | 'pumpkin' | 'bat'

/** What the timetable shows tonight, read from the facts the player was given. */
export interface Timetable {
  first: string
  /** From the first tram to the last, as written. */
  after: string
  /** The joke of the evening. */
  sticker: Sticker
}

const STICKERS: [RegExp, Sticker][] = [[/fantômes/, 'ghost'], [/citrouilles/, 'pumpkin'], [/vampires/, 'bat']]

/** What the timetable said, in the words of the story: the drawing knows nothing more than the player. */
export function readTimetable(facts: Fact[]): Timetable {
  const textOf = (id: string) => facts.find((fact) => fact.id === id)?.text ?? ''
  const [, first, after] = /un premier à (\d\d:\d\d), le dernier (\d h(?: \d\d)?) après/.exec(textOf('tram')) ?? []
  const sticker = STICKERS.find(([words]) => words.test(textOf('tarif')))?.[1]
  if (!first || !sticker) throw new Error('The timetable cannot read its facts')
  return { first, after, sticker }
}
