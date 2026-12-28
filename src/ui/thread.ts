import type { Contact } from '../game/rules'
import type { View } from '../game/session'
import type { Line } from '../story/story'
import { button, h, offerList, setText, type Offer } from './dom'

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

/** Adds the lines not shown yet: a thread only grows. */
export function appendLines(log: HTMLElement, lines: Line[]): void {
  for (const line of lines.slice(log.children.length)) {
    const sender = senderOf(line)
    log.append(h('p', { class: `line ${line.from}` },
      ...(sender ? [h('b', { class: 'sender' }, sender), ' '] : []),
      h('span', {}, line.text),
      ...(line.caption ? [' ', h('small', { class: 'caption' }, line.caption)] : []),
    ))
  }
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
  const replyBox = h('details', { class: 'replies' }, h('summary', {}, 'Répondre'), replies)
  const act = (key: string) => {
    atBottom = true
    return actions.act(key)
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
  const scrollDown = () => { log.scrollTop = log.scrollHeight }
  log.addEventListener('scroll', () => {
    atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 24
  })
  new ResizeObserver(() => { if (atBottom) scrollDown() }).observe(log)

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
      if (atBottom) scrollDown()
    },
  }
}

/** The map is opened from the lock screen. */
function isCheckOf(who: Contact, { action }: Offer): boolean {
  if (action.kind !== 'check' || action.id === 'carte') return false
  return (action.id === 'photo') === (who === 'ines')
}
