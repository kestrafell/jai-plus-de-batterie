import type { Look } from '../types'
import { absentPanel, cover, endPanel, fieldScene, portrait, siteMap } from './art'
import { readPlan } from './map'

export const look: Look = {
  cover,
  scene: fieldScene,
  portrait,
  map: {
    title: 'Plan',
    again: 'Revoir le plan',
    region: 'Plan du festival',
    log: 'Ce que montre le plan',
    you: 'Toi : devant la grande scène.',
    draw: (facts) => siteMap(readPlan(facts)),
  },
  endPanel,
  reveal: ({ right }) => [
    { who: 'zoe', title: 'Zoé n\'était pas à vos tentes.', story: 'Elle t\'écrivait de chez des inconnus, sous une très bonne couette. Elle s\'est endormie au milieu d\'un message.' },
    { who: 'karim', title: 'Karim était parti.', story: 'Il n\'osait pas te le dire. Il t\'écrivait d\'une aire de repos, puis de la suivante.' },
    { who: 'info', title: '« Info Festival » vendait du vent.', story: 'La navette existe, mais elle était complète. Le compte vendait 4,90 € des places qui n\'existent pas.' },
  ].filter(({ who }) => who !== right).map((other) => ({ ...other, panel: absentPanel(other.who) })),
}
