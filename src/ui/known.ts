import type { Episode, Source } from '../episodes/types'
import type { Fact } from '../game/rules'
import { openQuestion, toldList } from './answer'
import { button, h, setText } from './dom'
import { decorBox, type GameActions, type Screen } from './thread'

/** The facts found so far, by source, all alike: nothing says which one matters. With the question they may answer. */
export function knownScreen(episode: Episode, actions: GameActions): Screen {
  const { by, words } = episode.ask!
  const heading = h('h1', { tabindex: '-1' }, words.known)
  const question = h('p', { class: 'question' })
  const asked = h('div', { class: 'asked' }, h('p', { class: 'date' }, words.date), question)
  const told = toldList(episode)
  const none = h('p', { class: 'none' }, words.nothing)
  const groups = new Map(episode.sources.map(({ id, name }) => {
    const facts = h('div', { class: 'recit' })
    return [id, { facts, element: h('section', { class: 'known-group', hidden: '' }, h('h2', {}, name), facts) }]
  }))
  const decor = decorBox()
  const scroller = h('div', { class: 'scroller', role: 'region', tabindex: '0', 'aria-label': words.known },
    asked, told.element, none, ...[...groups.values()].map(({ element }) => element), decor.element)
  const again = button({ class: 'quiet' }, () => actions.go('map'), episode.look.map.again)
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Actions', tabindex: '-1' },
    again, button({ class: 'write' }, () => actions.go(by), words.write))
  return {
    element: h('section', { class: 'screen known' },
      h('header', { class: 'top' }, button({ class: 'back' }, actions.back, 'Retour'), heading), scroller, dock),
    dock,
    reads: [],
    focus() {
      heading.focus()
      scroller.scrollTop = 0
    },
    update(view) {
      const { facts, map } = view
      const open = openQuestion(episode, view)
      asked.hidden = open === null
      setText(question, open ?? '')
      told.update(view)
      decor.update(view)
      none.hidden = facts.length > 0
      again.hidden = map.length === 0
      const bySource = (source: Source): Fact[] => facts.filter((fact) => fact.source === source)
      for (const [source, { facts: box, element }] of groups) {
        const found = bySource(source)
        for (const { text } of found.slice(box.children.length)) box.append(h('p', {}, text))
        element.hidden = found.length === 0
      }
    },
  }
}
