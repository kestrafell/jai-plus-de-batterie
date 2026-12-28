/** The hours of a night, read from what is given to the texts, and the sum the player does. */
import type { Contact, Night } from '../../src/episodes/types'

export const minutesOf = (hour: string): number => Number(hour.slice(0, 2)) * 60 + Number(hour.slice(3))
export const announcedOf = ({ values }: Night, who: Contact) => minutesOf(values![`heure_${who}`])
export const realOf = ({ truth }: Night, who: Contact) => minutesOf(truth![who])

const NUMBERS: Record<string, number> = { cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, vingt: 20, trente: 30 }
export const numberOf = (word: string) => NUMBERS[word]
export const lengthOf = (duration: string) => {
  const [, hours, minutes] = /^(\d) h(?: (\d\d))?$/.exec(duration)!
  return Number(hours) * 60 + Number(minutes ?? 0)
}

/** The first hour of the fact about this person. */
export const startOf = ({ values: v = {} }: Night, who: Contact): number =>
  minutesOf({ malo: v.tram_debut, jeanne: v.concert_debut, idriss: v.machine_debut }[who]!)

/** When the event of this person took place, from the values of its fact alone. */
export function eventOf({ values: v = {} }: Night, who: Contact): number {
  switch (who) {
    case 'malo': return minutesOf(v.tram_debut) + lengthOf(v.tram_duree)
    case 'jeanne': return minutesOf(v.concert_debut) + numberOf(v.concert_morceaux) * numberOf(v.concert_minutes)
    default: return minutesOf(v.machine_debut) + lengthOf(v.machine_duree)
  }
}
