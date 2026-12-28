import type { Contact, Episode, ThreadId } from '../episodes/types'
import type { View } from '../game/session'
import { button, h, offerList, pricedButton, setText } from './dom'
import { bubbleTail, fromMarkup } from './parts'
import { appendLines, contactOf, decorBox, isCheckOf, type GameActions, type Screen } from './thread'

/** What the card of a contact repeats from the thread. */
const CARD_LINES = 2
const GOAL = 'Ouvre une conversation pour questionner, vérifier, accuser ou partir.'

/** The locked phone: latest messages, notifications, map and Éco. */
export function lockScreen(episode: Episode, actions: GameActions): Screen {
  const heading = h('h1', { class: 'sr-only', tabindex: '-1' }, 'Écran verrouillé')
  const decor = decorBox()
  const goal = h('p', { class: 'goal' }, GOAL)
  const cards = new Map(episode.contacts.map(({ id }) => [id, contactCard(episode, id, actions)]))
  const notices = episode.notices.map(({ id, name }) => noticeCard(episode, id, name, actions))

  const map = h('div', { class: 'offers' })
  const updateMap = offerList(map, 'check', actions.act)
  const mapAgain = pricedButton('check', () => actions.go('map'))
  mapAgain.update({ text: episode.look.map.again, cost: 0, enabled: true })
  const eco = pricedButton('mode', actions.toggleEco)
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Actions', tabindex: '-1' },
    map, mapAgain.element, eco.element)

  return {
    element: h('section', { class: 'screen lock' },
      heading,
      h('div', { class: 'scroller' }, fromMarkup(episode.look.scene()), decor.element, goal,
        ...[...cards.values(), ...notices].map((card) => card.element)),
      dock),
    dock,
    reads: episode.notices.map(({ id }) => id),
    focus(from) {
      const card = cards.get(from)
      // Back from a conversation: the player knows.
      if (card) goal.hidden = true
      ;(card?.element ?? heading).focus()
    },
    update(view, unread) {
      decor.update(view)
      for (const [id, card] of cards) card.update(view, unread[id])
      for (const notice of notices) notice.update(view)
      updateMap(view.options.filter((offer) => isCheckOf(episode, offer)))
      mapAgain.element.hidden = view.map.length === 0
      updateEco(view)
    },
  }

  function updateEco({ state }: View): void {
    if (!state.eco) {
      const note = state.timed ? 'Texte seul. La batterie baisse moins vite.' : 'Noir et blanc, texte seul.'
      eco.update({ text: 'Mode Éco', cost: 0, enabled: true }, note)
      return
    }
    const cost = state.timed ? episode.prices.ecoExit : 0
    const enabled = cost < state.battery
    eco.update({ text: 'Quitter l\'Éco', cost, enabled, ...(enabled ? {} : { reason: 'Pas assez de batterie' }) })
  }
}

function contactCard(episode: Episode, who: Contact, actions: GameActions) {
  const { name, detail } = contactOf(episode, who)
  const status = h('span', { class: 'unread' })
  const messages = Array.from({ length: CARD_LINES }, () => h('span', { class: 'message' }))
  const element = button({ class: `card ${who}` }, () => actions.go(who),
    fromMarkup(episode.look.portrait(who)),
    h('span', { class: 'bubble' }, fromMarkup(bubbleTail()),
      h('span', { class: 'card-head' }, h('b', {}, name), ' ', h('span', { class: 'detail' }, detail), ' ', status),
      ' ', h('span', { class: 'excerpt' }, ...messages.flatMap((message) => [message, ' ']))))
  return {
    element,
    update({ state, threads }: View, unread: number) {
      element.hidden = !state.arrived[who]
      const written = threads[who].filter((line) => line.from === who).slice(-CARD_LINES)
      messages.forEach((message, i) => setText(message, written[i]?.text ?? ''))
      setText(status, unread > 1 ? `${unread} nouveaux` : unread ? '1 nouveau' : '')
    },
  }
}

function noticeCard(episode: Episode, thread: ThreadId, name: string, actions: GameActions) {
  const log = h('div', { role: 'log', 'aria-label': name })
  const offers = h('div', { class: 'offers' })
  const updateOffers = offerList(offers, 'open', actions.act)
  const element = h('div', { class: `notice ${thread}` }, log, offers)
  return {
    element,
    update(view: View) {
      // Folded, not hidden: a log must already be there to announce its first line.
      element.classList.toggle('empty', view.threads[thread].length === 0)
      appendLines(episode, log, view.threads[thread])
      updateOffers(view.options.filter(({ action }) => action.kind === 'open' && action.id.startsWith(`${thread}_`)))
    },
  }
}
