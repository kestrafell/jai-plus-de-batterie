import { pointsTo } from '../game/rules'
import { campusMap } from './art'
import { button, h } from './dom'
import { fromMarkup } from './parts'
import { appendLines, type GameActions, type Screen } from './thread'

/** The campus after « Ouvrir la carte »: a drawing, then the same in writing. */
export function mapScreen(actions: GameActions): Screen {
  const heading = h('h1', { tabindex: '-1' }, 'Carte')
  const drawing = h('div', { class: 'plan', 'aria-hidden': 'true' })
  const legend = h('ul', { class: 'legend' })
  const log = h('div', { role: 'log', 'aria-label': 'Ce que montre la carte' })
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Actions', tabindex: '-1' },
    h('p', { class: 'no-leave' }, 'Pour partir, ouvre la conversation de Léo ou d\'Inès.'))

  return {
    element: h('section', { class: 'screen map' },
      h('header', { class: 'top' }, button({ class: 'back' }, () => actions.go('lock'), 'Retour'), heading),
      h('div', { class: 'scroller', tabindex: '0', role: 'region', 'aria-label': 'Plan du campus' }, drawing, legend, log),
      dock),
    dock,
    reads: [],
    focus() {
      heading.focus()
    },
    update({ state, map }) {
      if (map.length === 0 || drawing.hasChildNodes()) return
      const moving = pointsTo(state.night, 'carte') === 'A'
      drawing.append(fromMarkup(campusMap(moving)))
      legend.append(
        h('li', {}, h('b', {}, 'Toi'), ' : à la sortie de la fête.'),
        h('li', {}, h('b', {}, 'Léo'), moving ? ' : au parking, il bouge.' : ' : à la salle des fêtes, immobile.'),
        h('li', {}, h('b', {}, 'Arrêt Observatoire'), ' : plus haut, sur la route.'),
      )
      appendLines(log, map)
    },
  }
}
