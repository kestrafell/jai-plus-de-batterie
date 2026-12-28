import type { Contact } from '../game/rules'
import type { View } from '../game/session'
import type { Line } from '../story/story'
import { portrait } from './art'
import { button, h, offerList, setText, type Offer } from './dom'
import { bubbleTail, fromMarkup } from './parts'

export type ThreadId = keyof View['threads']
export type ScreenId = 'lock' | Contact | 'map'

export interface GameActions {
  /** Tells whether the action was accepted. */
  act(key: string): boolean
  toggleEco(): void
  /** To the lock screen, always one step back in the history. */
  go(screen: ScreenId): void
}

/** One screen of the phone, built once per game and updated in place. */
export interface Screen {
  element: HTMLElement
  /** Takes the focus when the focused button goes away. */
  dock: HTMLElement
  /** The threads whose messages can be read here. */
  reads: ThreadId[]
  focus(from: ScreenId): void
  update(view: View, unread: Record<ThreadId, number>): void
}

export const CONTACTS: Record<Contact, { name: string; detail: string }> = {
  leo: { name: 'Léo', detail: 'dans tes contacts' },
  ines: { name: 'Inès', detail: 'numéro inconnu' },
}
const SENDERS: Record<Line['from'], string> = {
  leo: 'Léo', ines: 'Inès', nuit: 'Nuit+', pub: 'Publicité', moi: 'Toi', recit: '',
}

/** Empty for the narration, and for a text that already opens with its sender. */
export function senderOf({ from, text }: Line): string {
  return text.startsWith(`${SENDERS[from]} :`) ? '' : SENDERS[from]
}

/** Room above the first new line, for its outline and the face beside it. */
const ABOVE_NEW = 8

const isContact = (from: Line['from']): from is Contact => from === 'leo' || from === 'ines'

/** Adds the lines not shown yet: a thread only grows. */
export function appendLines(log: HTMLElement, lines: Line[]): void {
  const shown = log.children.length
  // Only what arrives under the player's eyes moves, and Éco never does.
  const arriving = log.getClientRects().length > 0 && !document.documentElement.hasAttribute('data-eco')
  lines.slice(shown).forEach((line, i) => {
    const { from, text, caption } = line
    // Someone's face and name come once, with the first of their messages in a row.
    const first = lines[shown + i - 1]?.from !== from
    const sender = senderOf(line)
    const inBubble = isContact(from) || from === 'moi'
    const element = h('p', { class: `line ${from}${inBubble ? ' bubble' : ''}${first ? ' first' : ''}${arriving ? ' arriving' : ''}` },
      ...(first && isContact(from) ? [fromMarkup(portrait(from))] : []),
      ...(first && inBubble ? [fromMarkup(bubbleTail())] : []),
      ...(sender ? [h('b', { class: inBubble && (!first || from === 'moi') ? 'sender sr-only' : 'sender' }, sender), ' '] : []),
      h('span', {}, text),
      ...(caption ? [' ', h('small', { class: 'caption' }, caption)] : []),
    )
    // Otherwise it would play again each time the thread is opened.
    for (const end of ['animationend', 'animationcancel']) element.addEventListener(end, () => element.classList.remove('arriving'))
    log.append(element)
  })
}

/** The conversation with Léo or Inès, and all that can be done about it. */
export function threadScreen(who: Contact, actions: GameActions): Screen {
  const { name, detail } = CONTACTS[who]
  const heading = h('h1', { tabindex: '-1' }, name)
  const log = h('div', { class: 'scroller log', role: 'log', tabindex: '0', 'aria-label': `Messages de ${name}` })

  const checks = h('div', { class: 'offers' })
  const replies = h('div', { class: 'offers' })
  const leave = h('div', { class: 'offers' })
  const noLeave = h('p', { class: 'no-leave' })
  const replyList = h('div', { class: 'reply-list' }, replies)
  const replyBox = h('details', { class: 'replies' }, h('summary', {}, 'Répondre'),
    h('div', { class: 'reply-window' }, replyList))
  const showMore = () => {
    const left = replyList.scrollHeight - replyList.scrollTop - replyList.clientHeight
    replyBox.classList.toggle('more', left > 4)
  }
  replyList.addEventListener('scroll', showMore)
  new ResizeObserver(showMore).observe(replyList)
  new ResizeObserver(showMore).observe(replies)
  let acting = false
  const act = (key: string) => {
    acting = true
    const accepted = actions.act(key)
    acting = false
    return accepted
  }
  const updateChecks = offerList(checks, 'check', act)
  const updateReplies = offerList(replies, 'reply', (key) => {
    // A refused reply stays in sight, with its reason.
    if (act(key)) replyBox.open = false
  })
  const updateLeave = offerList(leave, 'leave', act)
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Actions', tabindex: '-1' },
    checks, replyBox, leave, noLeave)

  // The log follows its last message, unless the player went up to read.
  let atBottom = true
  const noteBottom = () => { atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 24 }
  const scrollDown = () => {
    log.scrollTop = log.scrollHeight
    noteBottom()
  }
  let height = 0
  log.addEventListener('scroll', () => {
    // Resized since then: the observer below decides, from where the player was before.
    if (log.clientHeight === height) noteBottom()
  })
  new ResizeObserver(() => {
    height = log.clientHeight
    if (atBottom) scrollDown()
    else noteBottom()
  }).observe(log)
  /** What the player asked for shows from its first line. What comes on its own never moves the text being read out of view. */
  const showNew = (first: HTMLElement) => {
    // Not the rectangles: a bubble that pops is smaller at first.
    const start = first.offsetTop - log.offsetTop - ABOVE_NEW
    const fits = log.scrollHeight - log.clientHeight <= start
    if (acting && !fits) {
      log.scrollTop = start
      noteBottom()
    } else if (acting || (atBottom && fits)) scrollDown()
    else noteBottom()
  }

  return {
    element: h('section', { class: `screen thread ${who}` },
      h('header', { class: 'top' },
        button({ class: 'back' }, () => actions.go('lock'), 'Retour'),
        heading,
        h('span', { class: 'detail' }, detail)),
      log, dock),
    dock,
    reads: [who],
    focus() {
      heading.focus()
      scrollDown()
    },
    update({ state, threads, options }) {
      const shown = log.children.length
      appendLines(log, threads[who])
      updateChecks(options.filter((offer) => isCheckOf(who, offer)))
      const answers = options.filter(({ action }) =>
        (action.kind === 'reply' || action.kind === 'accuse') && action.to === who)
      updateReplies(answers)
      replyBox.hidden = answers.length === 0
      const departures = options.filter(({ action }) => action.kind === 'leave' && action.to === who)
      updateLeave(departures)
      // Holds the place of the departure, so that nothing moves under the finger.
      noLeave.hidden = departures.length > 0
      setText(noLeave, state.patience[who] === 0 ? 'Plus personne ne t\'attend là-bas.' : 'Tu ne sais pas encore où aller.')
      const first = log.children[shown]
      if (first) showNew(first as HTMLElement)
    },
  }
}

/** The map is opened from the lock screen. */
function isCheckOf(who: Contact, { action }: Offer): boolean {
  if (action.kind !== 'check' || action.id === 'carte') return false
  return (action.id === 'photo') === (who === 'ines')
}
