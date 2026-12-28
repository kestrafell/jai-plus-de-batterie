import type { Contact, Look, Night } from '../types'
import { cover, endPanel, landingScene, momentPanel, portrait, timetable } from './art'
import { readTimetable } from './map'

const OWNERS: Record<Contact, string> = { malo: 'de Malo', jeanne: 'de Jeanne', idriss: 'd\'Idriss' }
const HIDDEN: Record<Contact, string> = { malo: 'chez la voisine', jeanne: 'dans la sacoche', idriss: 'à la laverie' }

interface Moment {
  who: Contact
  /** What their phone showed, and what time it was. */
  shown: string
  real: string
}

/** The three moments, the earliest first: all are before midnight, so that the hours sort as they are written. */
const inOrder = ({ values = {}, truth = {} }: Night): Moment[] => Object.keys(HIDDEN)
  .map((who) => ({ who, shown: values[`heure_${who}`], real: truth[who] }))
  .sort((one, other) => one.real.localeCompare(other.real))

/** What the wrong phone showed and what time it was, then the real order: what someone mistook who went to the wrong place. */
export function truthOf(night: Night): { who: Contact; title: string; story: string } {
  const moments = inOrder(night)
  const { who, shown, real } = moments.find((moment) => moment.shown !== moment.real)!
  const [first, second, last] = moments.map((moment) => `${HIDDEN[moment.who]} à ${moment.real}`)
  const [way, was] = shown > real ? ['d\'avance', 'il n\'était que'] : ['de retard', 'il était déjà']
  return {
    who,
    title: `Le téléphone ${OWNERS[who]} avait une heure ${way}.`,
    story: `Quand il affichait ${shown}, ${was} ${real}. La clé est donc passée ${first}, puis ${second}, et enfin ${last}.`,
  }
}

/** The evening as it was: a drawing for each moment, its real hour, and what the wrong phone showed instead. */
const strip = (night: Night) => `<div class="strip"><ol>${inOrder(night).map(({ who, shown, real }) =>
  `<li>${momentPanel(who)}<p><b>${real}</b> ${HIDDEN[who]}${shown === real ? '' : ` <small>et non ${shown}</small>`}</p></li>`).join('')}</ol></div>`

export const look: Look = {
  cover,
  scene: landingScene,
  portrait,
  map: {
    title: 'Horaires',
    again: 'Revoir les horaires',
    region: 'Horaires du tram',
    log: 'Ce que disent les horaires',
    you: 'Toi : sur le palier, devant ta porte.',
    draw: (facts) => timetable(readTimetable(facts)),
  },
  endPanel,
  // Nobody was absent, and nobody lied: only the phone, and only for someone who found it.
  reveal: (night, proven) => (proven.length > 0 ? [{ ...truthOf(night), panel: strip(night) }] : []),
}
