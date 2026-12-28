import type { Contact, Episode, ThreadId } from '../episodes/types'
import type { View } from '../game/session'
import { button, cueMore, h, offerList, pricedButton, setText, typeset } from './dom'
import { bubbleTail, fromMarkup } from './parts'
import { appendLines, contactOf, countAccusations, decorBox, isCheckOf, type GameActions, type Screen } from './thread'

/** What the card of a contact repeats from the thread: less when there are more than two of them. */
const cardLines = ({ contacts }: Episode) => (contacts.length > 2 ? 1 : 2)
const OVER = 'Tu n\'as plus d\'accusation. Ouvre une conversation pour partir.'
const GOAL = 'Ouvre une conversation pour questionner, vérifier, accuser ou partir.'

const ABOVE_GOAL = 8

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

  const scroller = h('div', { class: 'scroller' }, fromMarkup(episode.look.scene()), decor.element, goal,
    ...[...cards.values(), ...notices].map((card) => card.element))
  const element = h('section', { class: 'screen lock' }, heading, scroller, dock)
  // One conversation too many for a small phone: something must say that there is more below.
  if (episode.contacts.length > 2) {
    element.classList.add('crowded')
    cueMore(scroller, element)
  }

  return {
    element,
    dock,
    reads: episode.notices.map(({ id }) => id),
    focus(from) {
      const card = cards.get(from)
      if (card) {
        // The player knows, until the accusations run out.
        goal.hidden = goal.textContent === typeset(GOAL)
      }
      const isOver = goal.textContent === typeset(OVER)
      ;(card?.element ?? heading).focus({ preventScroll: isOver })
      // The way out, with the conversations under it.
      if (isOver) scroller.scrollTop = goal.offsetTop - scroller.offsetTop - ABOVE_GOAL
    },
    update(view, unread) {
      decor.update(view)
      const count = countAccusations(episode, view)
      // From the first one on. The rule said how many there were.
      if (count && count.left < episode.accusations) {
        setText(goal, count.left > 0 ? count.words : OVER)
        goal.hidden = false
      }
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
  const messages = Array.from({ length: cardLines(episode) }, () => h('span', { class: 'message' }))
  const element = button({ class: `card ${who}` }, () => actions.go(who),
    fromMarkup(episode.look.portrait(who)),
    h('span', { class: 'bubble' }, fromMarkup(bubbleTail()),
      h('span', { class: 'card-head' }, h('b', {}, name), ' ', h('span', { class: 'detail' }, detail), ' ', status),
      ' ', h('span', { class: 'excerpt' }, ...messages.flatMap((message) => [message, ' ']))))
  return {
    element,
    update({ state, threads }: View, unread: number) {
      element.hidden = !state.arrived[who]
      const written = threads[who].filter((line) => line.from === who).slice(-messages.length)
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
