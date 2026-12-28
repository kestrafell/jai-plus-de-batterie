import type { Contact, PointId } from '../game/rules'
import type { View } from '../game/session'
import type { Line } from '../story/story'
import { portrait } from './art'
import { button, cueMore, h, offerList, pricedButton, type Offer } from './dom'
import { bubbleTail, fromMarkup } from './parts'

export type ThreadId = keyof View['threads']
export type ScreenId = 'lock' | Contact | 'map' | `confront-${Contact}`

/** Where « Retour » leads. */
export function parentOf(screen: ScreenId): ScreenId {
  if (screen === 'confront-leo') return 'leo'
  return screen === 'confront-ines' ? 'ines' : 'lock'
}

export interface GameActions {
  /** Tells whether the action was accepted. */
  act(key: string): boolean
  /** Tells whether the pair was sent. */
  confront(to: Contact, phrase: PointId, fact: string): boolean
  toggleEco(): void
  /** Up to the lock screen or a conversation, this goes back in the history. */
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
/** What a contact writes when accused: the answer, then the closing line. */
const ANSWER_LINES = 2
const SAFE_RETURN_MS = 1000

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

/** The date, the music and the bracelets: they never change during a night. */
export function decorBox() {
  const element = h('p', { class: 'recit decor' })
  return {
    element,
    update({ decor }: View) {
      if (!element.hasChildNodes()) element.append(...decor.flatMap(({ text }) => [h('span', {}, text), ' ']))
    },
  }
}

/** The word before a name: « de Léo », « d'Inès ». */
export const before = (word: 'de' | 'que', name: string): string =>
  /^[AEIOUYÉÈI]/.test(name) ? `${word.slice(0, -1)}'${name}` : `${word} ${name}`

/** The conversation with Léo or Inès, and all that can be done about it. */
export function threadScreen(who: Contact, actions: GameActions): Screen {
  const { name, detail } = CONTACTS[who]
  const heading = h('h1', { tabindex: '-1' }, name)
  const log = h('div', { class: 'scroller log', role: 'log', tabindex: '0', 'aria-label': `Messages ${before('de', name)}` })

  const checks = h('div', { class: 'offers' })
  const replies = h('div', { class: 'offers' })
  const accuse = pricedButton('accuse', () => {
    if (accuse.element.getAttribute('aria-disabled') !== 'true') actions.go(`confront-${who}`)
  })
  const leave = h('div', { class: 'offers' })
  // Holds the place of the departure, so that nothing moves under the finger.
  const noLeave = h('p', { class: 'no-leave' }, 'Tu ne sais pas encore où aller.')
  const replyList = h('div', { class: 'reply-list' }, replies)
  const replyBox = h('details', { class: 'replies' }, h('summary', {}, 'Répondre'),
    h('div', { class: 'reply-window' }, replyList))
  cueMore(replyList, replyBox)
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
  const updateLeave = offerList(leave, 'leave', (key) => {
    if (!resting) act(key)
  })
  let departures: Offer[] = []
  /** Just back from the accusation. The departure is where « Envoyer » was: one tap too many must not end the night. */
  let resting = false
  let rest = 0
  const showLeave = () => updateLeave(departures.map((offer) => ({ ...offer, enabled: offer.enabled && !resting })))
  const restLeave = () => {
    clearTimeout(rest)
    resting = true
    showLeave()
    rest = window.setTimeout(() => {
      resting = false
      showLeave()
    }, SAFE_RETURN_MS)
  }
  const dock = h('div', { class: 'dock', role: 'group', 'aria-label': 'Actions', tabindex: '-1' },
    checks, replyBox, accuse.element, leave, noLeave)

  // The log follows its last message, unless the player went up to read.
  let atBottom = true
  let place = 0
  const noteBottom = () => {
    atBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 24
    place = log.scrollTop
  }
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
    // Hidden: the place is kept for the way back.
    if (log.clientHeight === 0) return
    height = log.clientHeight
    if (atBottom) scrollDown()
    else noteBottom()
  }).observe(log)
  const topOf = (element: HTMLElement) => element.offsetTop - log.offsetTop - ABOVE_NEW
  /** Lines written when the conversation was last on screen. */
  let seen = 0
  /** Back from the accusation: at the answer when there is one, otherwise where the player was reading. */
  const showReturn = () => {
    const added = [...log.children].slice(seen) as HTMLElement[]
    const sent = added.findIndex((line) => line.matches('.moi'))
    if (sent < 0) {
      if (atBottom) scrollDown()
      else log.scrollTop = place
      return
    }
    const answer = added.slice(sent).find((line) => !line.matches('.moi'))!
    const last = added.slice(added.indexOf(answer)).filter((line) => line.matches(`.${who}`)).slice(0, ANSWER_LINES).at(-1)!
    const end = last.offsetTop + last.offsetHeight + ABOVE_NEW - log.offsetTop
    // All of it when it fits, else its end, and the answer in any case.
    log.scrollTop = Math.min(topOf(answer), Math.max(topOf(added[sent]), end - log.clientHeight))
    noteBottom()
  }
  /** What the player asked for shows from its first line. What comes on its own never moves the text being read out of view. */
  const showNew = (first: HTMLElement) => {
    // Not the rectangles: a bubble that pops is smaller at first.
    const start = topOf(first)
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
    focus(from) {
      const back = parentOf(from) === who
      if (back) restLeave()
      // After an accusation, the button is of no more use: the reading starts again from the top.
      if (back && accuse.element.getAttribute('aria-disabled') !== 'true') accuse.element.focus()
      else heading.focus()
      if (back) showReturn()
      else scrollDown()
      seen = log.children.length
    },
    update({ threads, options, confronting }) {
      const shown = log.children.length
      appendLines(log, threads[who])
      updateChecks(options.filter((offer) => isCheckOf(who, offer)))
      const answers = options.filter(({ action }) =>
        action.kind === 'reply' && action.to === who)
      updateReplies(answers)
      replyBox.hidden = answers.length === 0
      departures = options.filter(({ action }) => action.kind === 'leave' && action.to === who)
      showLeave()
      noLeave.hidden = departures.length > 0
      const { enabled, reason } = confronting[who]
      // Opening it is free: the price is on the button that sends.
      accuse.update({ text: 'Ça ne colle pas', cost: 0, enabled, reason }, `Accuse ${name} : une phrase, un fait.`)
      const first = log.children[shown]
      if (first && log.clientHeight > 0) {
        showNew(first as HTMLElement)
        seen = log.children.length
      }
    },
  }
}

/** The map is opened from the lock screen. */
function isCheckOf(who: Contact, { action }: Offer): boolean {
  if (action.kind !== 'check' || action.id === 'carte') return false
  return (action.id === 'photo') === (who === 'ines')
}
