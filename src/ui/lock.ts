import { ECO_EXIT_COST, type Contact } from '../game/rules'
import type { View } from '../game/session'
import { portrait, streetScene } from './art'
import { button, h, offerList, pricedButton, setText, type Offer } from './dom'
import { bubbleTail, fromMarkup } from './parts'
import { CONTACTS, appendLines, decorBox, type GameActions, type Screen, type ThreadId } from './thread'

/** What the card of a contact repeats from the thread. */
const CARD_LINES = 2
const GOAL = 'Ouvre une conversation pour questionner, vérifier, accuser ou partir.'

/** The locked phone: latest messages, notifications, map and Éco. */
export function lockScreen(actions: GameActions): Screen {
  const heading = h('h1', { class: 'sr-only', tabindex: '-1' }, 'Écran verrouillé')
  const decor = decorBox()
  const goal = h('p', { class: 'goal' }, GOAL)
  const leo = contactCard('leo', actions)
  const ines = contactCard('ines', actions)
  const nuit = noticeCard('nuit', 'Nuit+', actions)
  const pub = noticeCard('pub', 'Publicité', actions)

  const map = h('div', { class: 'offers' })
  const updateMap = offerList(map, 'check', actions.act)
  const mapAgain = pricedButton('check', () => actions.go('map'))
  mapAgain.update({ text: 'Revoir la carte', cost: 0, enabled: true })
  const eco = pricedButton('mode', actions.toggleEco)
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Actions', tabindex: '-1' },
    map, mapAgain.element, eco.element)

  return {
    element: h('section', { class: 'screen lock' },
      heading,
      h('div', { class: 'scroller' }, fromMarkup(streetScene()), decor.element, goal, leo.element, ines.element, nuit.element, pub.element),
      dock),
    dock,
    reads: ['nuit', 'pub'],
    focus(from) {
      // Back from a conversation: the player knows.
      if (from === 'leo' || from === 'ines') goal.hidden = true
      const card = from === 'leo' ? leo.element : from === 'ines' ? ines.element : heading
      card.focus()
    },
    update(view, unread) {
      decor.update(view)
      leo.update(view, unread.leo)
      ines.update(view, unread.ines)
      nuit.update(view)
      pub.update(view)
      updateMap(view.options.filter(isMap))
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
    const cost = state.timed ? ECO_EXIT_COST : 0
    const enabled = cost < state.battery
    eco.update({ text: 'Quitter l\'Éco', cost, enabled, ...(enabled ? {} : { reason: 'Pas assez de batterie' }) })
  }
}

const isMap = ({ action }: Offer) => action.kind === 'check' && action.id === 'carte'

function contactCard(who: Contact, actions: GameActions) {
  const { name, detail } = CONTACTS[who]
  const status = h('span', { class: 'unread' })
  const messages = Array.from({ length: CARD_LINES }, () => h('span', { class: 'message' }))
  const element = button({ class: `card ${who}` }, () => actions.go(who),
    fromMarkup(portrait(who)),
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

function noticeCard(thread: ThreadId & ('nuit' | 'pub'), name: string, actions: GameActions) {
  const log = h('div', { role: 'log', 'aria-label': name })
  const offers = h('div', { class: 'offers' })
  const updateOffers = offerList(offers, 'open', actions.act)
  const element = h('div', { class: `notice ${thread}` }, log, offers)
  return {
    element,
    update(view: View) {
      // Folded, not hidden: a log must already be there to announce its first line.
      element.classList.toggle('empty', view.threads[thread].length === 0)
      appendLines(log, view.threads[thread])
      updateOffers(view.options.filter(({ action }) => action.kind === 'open' && action.id.startsWith(`${thread}_`)))
    },
  }
}
