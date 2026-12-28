import { drawing, panel } from '../../ui/parts'
import type { Contact, Look, Night } from '../types'

// The drawings of night 3 are still to be made: blank frames hold their place.
const blankPanel = () => panel('blank', 160, '')

const OWNERS: Record<Contact, string> = { malo: 'de Malo', jeanne: 'de Jeanne', idriss: 'd\'Idriss' }
const HIDDEN: Record<Contact, string> = { malo: 'chez la voisine', jeanne: 'dans la sacoche', idriss: 'à la laverie' }

/** The three moments, the earliest first: all are before midnight, so that the hours sort as they are written. */
const inOrder = ({ values = {} }: Night) => Object.keys(HIDDEN)
  .map((who) => ({ who, shown: values[`heure_${who}`], real: values[`juste_${who}`] }))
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

export const look: Look = {
  cover: () => drawing('cover-drawing', [0, 20, 160, 150], ''),
  scene: blankPanel,
  portrait: () => drawing('face', [-34, -81, 68, 96], ''),
  map: {
    title: 'Horaires',
    again: 'Revoir les horaires',
    region: 'Horaires du tram',
    log: 'Ce que disent les horaires',
    you: 'Toi : sur le palier, devant ta porte.',
    draw: blankPanel,
  },
  endPanel: blankPanel,
  // Nobody was absent, and nobody lied: only the phone, and only for someone who found it.
  reveal: (night, proven) => (proven.length > 0 ? [{ ...truthOf(night), panel: blankPanel() }] : []),
}
