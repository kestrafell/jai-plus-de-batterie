import { drawing, panel } from '../../ui/parts'
import type { Look } from '../types'

// The drawings of night 4 are still to be made: blank frames hold their place.
const blankPanel = () => panel('blank', 160, '')

export const look: Look = {
  cover: () => drawing('cover-drawing', [0, 20, 160, 150], ''),
  scene: blankPanel,
  portrait: () => drawing('face', [-34, -81, 68, 96], ''),
  map: {
    title: 'Plan du quartier',
    again: 'Revoir le plan',
    region: 'Plan du quartier',
    log: 'Ce que dit le plan',
    you: 'Toi : dans ton salon, dans le noir.',
    draw: blankPanel,
  },
  endPanel: blankPanel,
  // Nobody lied but the player: the end has its own page to make.
  reveal: () => [],
}
