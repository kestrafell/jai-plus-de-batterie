import { drawing, panel } from '../../ui/parts'
import type { Look } from '../types'

// The drawings of night 2 are still to be made: blank frames hold their place.
const blankPanel = () => panel('blank', 160, '')

export const look: Look = {
  scene: blankPanel,
  portrait: () => drawing('face', [-34, -81, 68, 96], ''),
  map: {
    title: 'Plan',
    again: 'Revoir le plan',
    region: 'Plan du festival',
    log: 'Ce que montre le plan',
    you: 'Toi : devant la grande scène.',
    draw: blankPanel,
  },
  endPanel: blankPanel,
  reveal: (right) => [
    { who: 'zoe', title: 'Zoé n\'était pas à vos tentes.', story: 'Elle t\'écrivait de chez des inconnus, sous une très bonne couette. Elle s\'est endormie au milieu d\'un message.' },
    { who: 'karim', title: 'Karim était parti.', story: 'Il n\'osait pas te le dire. Il t\'écrivait d\'une aire de repos, puis de la suivante.' },
    { who: 'info', title: '« Info Festival » vendait du vent.', story: 'La navette existe, mais elle était complète. Le compte vendait 4,90 € des places qui n\'existent pas.' },
  ].filter(({ who }) => who !== right).map(({ title, story }) => ({ title, panel: blankPanel(), story })),
}
