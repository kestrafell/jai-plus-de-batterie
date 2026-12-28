import { pointsTo } from '../game/rules'
import { button, h } from './dom'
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
      drawing.innerHTML = plan(moving)
      legend.append(
        h('li', {}, h('b', {}, 'Toi'), ' : à la sortie de la fête.'),
        h('li', {}, h('b', {}, 'Léo'), moving ? ' : au parking, il bouge.' : ' : à la salle des fêtes, immobile.'),
        h('li', {}, h('b', {}, 'Arrêt Observatoire'), ' : plus haut, sur la route.'),
      )
      appendLines(log, map)
    },
  }
}

/** Static markup, with no text from outside. */
function plan(moving: boolean): string {
  const leo = moving ? 'translate(252 62)' : 'translate(62 158)'
  return `<svg viewBox="0 0 320 210">
    <path class="road" d="M0 196H320M108 196V112H320M200 112V0M108 112V60H0"/>
    <g class="place">
      <rect x="18" y="126" width="78" height="56"/>
      <rect x="214" y="18" width="92" height="80"/>
      <path class="bays" d="M232 18v20M250 18v20M268 18v20M286 18v20"/>
      <path class="stop" d="M58 60V30M46 30h24v-14h-24z"/>
    </g>
    <g class="names">
      <text x="18" y="120">Salle des fêtes</text>
      <text x="214" y="12">Parking</text>
      <text x="78" y="28">Arrêt</text><text x="78" y="42">Observatoire</text>
    </g>
    <g class="you" transform="translate(118 166)"><rect x="-6" y="-6" width="12" height="12"/><text x="12" y="5">Toi</text></g>
    <g transform="${leo}"><g class="${moving ? 'leo-point moving' : 'leo-point'}">
      ${moving ? '<path class="trail" d="M-20 -6h40v12h-40z"/>' : ''}
      <circle r="7"/><text x="${moving ? -10 : 11}" y="${moving ? 24 : 5}">Léo</text>
    </g></g>
  </svg>`
}
