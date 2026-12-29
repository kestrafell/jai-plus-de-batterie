import type { Episode, PlaceInfo } from '../episodes/types'
import { button, h, typeset } from './dom'
import { fromMarkup } from './parts'
import type { Fact } from '../game/rules'
import { appendLines, before, type GameActions, type Screen } from './thread'

/** The map once it is bought: a drawing, then the same in writing, or a card for each place. */
export function mapScreen(episode: Episode, actions: GameActions): Screen {
  const { map: look } = episode.look
  if (look.places) return placesScreen(episode, look.places, actions)
  const draw = look.draw!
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
      drawing.append(fromMarkup(draw(facts)))
      appendLines(episode, log, map)
    },
  }
}

/** Places to compare: the same lines in the same order in each card. The day and the hours that they depend on stay in view. */
function placesScreen(episode: Episode, places: (facts: Fact[]) => PlaceInfo[], actions: GameActions): Screen {
  const { map: look } = episode.look
  const ask = episode.ask!
  const heading = h('h1', { tabindex: '-1' }, look.title)
  const intro = h('p', { class: 'intro' })
  const cards = h('div', { class: 'places' })
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Actions', tabindex: '-1' },
    button({ class: 'write' }, () => actions.go(ask.by), ask.words.write))
  return {
    element: h('section', { class: 'screen map' },
      h('header', { class: 'top' }, button({ class: 'back' }, () => actions.go('lock'), 'Retour'), heading),
      h('p', { class: 'when' }, h('b', {}, `${ask.words.date}.`), ' ', look.you),
      h('div', { class: 'scroller', tabindex: '0', role: 'region', 'aria-label': look.region }, intro, cards),
      dock),
    dock,
    reads: [],
    focus() {
      heading.focus()
    },
    update({ map, facts }) {
      if (map.length === 0 || cards.hasChildNodes()) return
      intro.textContent = typeset(map[0].text)
      cards.append(...places(facts).map(({ name, drawing, notices }) => h('section', { class: 'place-card' },
        h('div', { class: 'place-head' }, fromMarkup(drawing), h('h2', {}, name)),
        h('ul', {}, ...notices.map((notice) => h('li', {}, fromMarkup(notice.sign),
          h('span', {}, h('b', {}, `${notice.name} :`), ' ', notice.text)))))))
    },
  }
}
