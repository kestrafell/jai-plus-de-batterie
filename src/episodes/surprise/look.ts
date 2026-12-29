import type { Look } from '../types'
import { cover, endPanel, landmarkDrawing, livingRoomScene, placeDrawing, portrait, signDrawing } from './art'
import { readPlaces } from './map'

export const look: Look = {
  cover,
  scene: livingRoomScene,
  portrait,
  map: {
    title: 'Plan du quartier',
    again: 'Revoir le plan',
    region: 'Les trois lieux',
    log: 'Ce que dit le plan',
    you: 'Où que tu dises être, tu y es depuis 19:15, et tu pars à 20 h.',
    places: (facts) => readPlaces(facts).map(({ id, name, landmark, notices }) => ({
      name,
      drawing: placeDrawing(id),
      // The door shows what it faces.
      notices: notices.map(({ sign, ...notice }) => ({ ...notice, sign: sign === 'porte' ? landmarkDrawing(landmark) : signDrawing(sign) })),
    })),
  },
  endPanel: (ending, _right, _went, flavour) => endPanel(ending, flavour),
  // Nobody lied but the player: the end goes through the three answers instead.
  reveal: () => [],
}
