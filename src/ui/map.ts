import type { Fact } from '../game/rules'
import { campusMap, type Plan } from './art'
import { button, h } from './dom'
import { fromMarkup } from './parts'
import { appendLines, type GameActions, type Screen } from './thread'

/** What the map check said, in the words of the story: the drawing knows nothing more than the player. */
export function readPlan(facts: Fact[]): Plan {
  const read = (id: string, words: RegExp): RegExpExecArray => {
    const found = words.exec(facts.find((fact) => fact.id === id)?.text ?? '')
    if (!found) throw new Error(`The map cannot read the fact "${id}"`)
    return found
  }
  const street = (name: string) => (name === 'du Port' ? 'port' : 'lilas')
  const [, closed] = read('niveau', /(profond|surface) est fermé/)
  const [, place, time] = read('position', /sur (le parking|la salle).* (\d\d:\d\d)/)
  const [, where, moved] = read('arret', /: rue (du Port|des Lilas)\..*?(?:déplacé rue (du Port|des Lilas)|$)/)
  return {
    closedLevel: closed === 'profond' ? 2 : 1,
    leo: { at: place === 'le parking' ? 'parking' : 'salle', time },
    stop: { street: street(where), movedTo: moved ? street(moved) : null },
  }
}

/** The campus after « Ouvrir la carte »: a drawing, then the same in writing. */
export function mapScreen(actions: GameActions): Screen {
  const heading = h('h1', { tabindex: '-1' }, 'Carte')
  const drawing = h('div', { class: 'plan', 'aria-hidden': 'true' })
  const you = h('p', { class: 'you' }, 'Toi : à la sortie de la salle des fêtes.')
  const log = h('div', { role: 'log', 'aria-label': 'Ce que montre la carte' })
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Actions', tabindex: '-1' },
    h('p', { class: 'no-leave' }, 'Pour partir, ouvre la conversation de Léo ou d\'Inès.'))

  return {
    element: h('section', { class: 'screen map' },
      h('header', { class: 'top' }, button({ class: 'back' }, () => actions.go('lock'), 'Retour'), heading),
      h('div', { class: 'scroller', tabindex: '0', role: 'region', 'aria-label': 'Plan du campus' }, drawing, you, log),
      dock),
    dock,
    reads: [],
    focus() {
      heading.focus()
    },
    update({ map, facts }) {
      if (map.length === 0 || drawing.hasChildNodes()) return
      drawing.append(fromMarkup(campusMap(readPlan(facts))))
      appendLines(log, map)
    },
  }
}
