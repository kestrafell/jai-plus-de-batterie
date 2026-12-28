import type { Episode } from '../episodes/types'
import { button, h } from './dom'
import { fromMarkup } from './parts'
import { appendLines, before, type GameActions, type Screen } from './thread'

/** The map once it is bought: a drawing, then the same in writing. */
export function mapScreen(episode: Episode, actions: GameActions): Screen {
  const { map: look } = episode.look
  const names = episode.contacts.map(({ name }) => before('de', name))
  const someone = [names.slice(0, -1).join(', '), names.at(-1)].join(' ou ')
  const heading = h('h1', { tabindex: '-1' }, look.title)
  const drawing = h('div', { class: 'plan', 'aria-hidden': 'true' })
  const you = h('p', { class: 'you' }, look.you)
  const log = h('div', { role: 'log', 'aria-label': look.log })
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Actions', tabindex: '-1' },
    h('p', { class: 'no-leave' }, `Pour partir, ouvre la conversation ${someone}.`))

  return {
    element: h('section', { class: 'screen map' },
      h('header', { class: 'top' }, button({ class: 'back' }, () => actions.go('lock'), 'Retour'), heading),
      h('div', { class: 'scroller', tabindex: '0', role: 'region', 'aria-label': look.region }, drawing, you, log),
      dock),
    dock,
    reads: [],
    focus() {
      heading.focus()
    },
    update({ map, facts }) {
      if (map.length === 0 || drawing.hasChildNodes()) return
      drawing.append(fromMarkup(look.draw(facts)))
      appendLines(episode, log, map)
    },
  }
}
